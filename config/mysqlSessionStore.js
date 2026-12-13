const session = require('express-session');
const db = require('./database');

const SESSION_TABLE_SQL = `
    CREATE TABLE IF NOT EXISTS app_sessions (
        session_id VARCHAR(128) NOT NULL PRIMARY KEY,
        expires_at BIGINT UNSIGNED NOT NULL,
        session_data MEDIUMTEXT NOT NULL,
        INDEX idx_app_sessions_expires (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
`;

class MySQLSessionStore extends session.Store {
    constructor(ttlMs, pool = db) {
        super();
        this.ttlMs = ttlMs;
        this.db = pool;
        this.ready = this.db.query(SESSION_TABLE_SQL);
        this.lastCleanup = 0;
    }

    expiresAt(sessionData) {
        const explicitExpiry = sessionData.cookie && sessionData.cookie.expires
            ? new Date(sessionData.cookie.expires).getTime()
            : NaN;
        return Number.isFinite(explicitExpiry) ? explicitExpiry : Date.now() + this.ttlMs;
    }

    get(sessionId, callback) {
        this.ready
            .then(() => this.db.query(
                'SELECT session_data, expires_at FROM app_sessions WHERE session_id = ? LIMIT 1',
                [sessionId]
            ))
            .then(([rows]) => {
                if (!rows.length) return callback(null, null);
                if (Number(rows[0].expires_at) <= Date.now()) {
                    return this.destroy(sessionId, (error) => callback(error || null, null));
                }
                return callback(null, JSON.parse(rows[0].session_data));
            })
            .catch(callback);
    }

    set(sessionId, sessionData, callback) {
        this.ready
            .then(() => this.db.query(
                `INSERT INTO app_sessions (session_id, expires_at, session_data)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at), session_data = VALUES(session_data)`,
                [sessionId, this.expiresAt(sessionData), JSON.stringify(sessionData)]
            ))
            .then(() => this.cleanupExpired())
            .then(() => callback && callback(null))
            .catch((error) => callback && callback(error));
    }

    touch(sessionId, sessionData, callback) {
        this.ready
            .then(() => this.db.query(
                'UPDATE app_sessions SET expires_at = ? WHERE session_id = ?',
                [this.expiresAt(sessionData), sessionId]
            ))
            .then(() => callback && callback(null))
            .catch((error) => callback && callback(error));
    }

    destroy(sessionId, callback) {
        this.ready
            .then(() => this.db.query('DELETE FROM app_sessions WHERE session_id = ?', [sessionId]))
            .then(() => callback && callback(null))
            .catch((error) => callback && callback(error));
    }

    cleanupExpired() {
        const now = Date.now();
        if (now - this.lastCleanup < 60 * 60 * 1000) return Promise.resolve();
        this.lastCleanup = now;
        return this.db.query('DELETE FROM app_sessions WHERE expires_at <= ?', [now]);
    }
}

module.exports = MySQLSessionStore;
