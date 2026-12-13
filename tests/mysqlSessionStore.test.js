const test = require('node:test');
const assert = require('node:assert/strict');
const MySQLSessionStore = require('../config/mysqlSessionStore');

function createFakePool() {
    const rows = new Map();
    return {
        rows,
        async query(sql, params = []) {
            if (sql.includes('INSERT INTO app_sessions')) {
                rows.set(params[0], { expires_at: params[1], session_data: params[2] });
                return [{ affectedRows: 1 }];
            }
            if (sql.includes('SELECT session_data')) {
                const row = rows.get(params[0]);
                return [[row ? { ...row } : undefined].filter(Boolean)];
            }
            if (sql.includes('UPDATE app_sessions')) {
                const row = rows.get(params[1]);
                if (row) row.expires_at = params[0];
                return [{ affectedRows: row ? 1 : 0 }];
            }
            if (sql.includes('DELETE FROM app_sessions WHERE session_id')) {
                rows.delete(params[0]);
                return [{ affectedRows: 1 }];
            }
            if (sql.includes('DELETE FROM app_sessions WHERE expires_at')) {
                for (const [id, row] of rows) if (row.expires_at <= params[0]) rows.delete(id);
                return [{ affectedRows: 0 }];
            }
            return [{ affectedRows: 0 }];
        }
    };
}

function call(store, method, ...args) {
    return new Promise((resolve, reject) => {
        store[method](...args, (error, value) => error ? reject(error) : resolve(value));
    });
}

test('MySQL session store persists, reloads, touches, and destroys a session', async () => {
    const pool = createFakePool();
    const store = new MySQLSessionStore(60000, pool);
    const value = { cookie: { maxAge: 60000 }, user: { id: 9 } };

    await call(store, 'set', 'session-1', value);
    assert.deepEqual(await call(store, 'get', 'session-1'), value);
    await call(store, 'touch', 'session-1', value);
    await call(store, 'destroy', 'session-1');
    assert.equal(await call(store, 'get', 'session-1'), null);
});

test('MySQL session store does not return an expired session', async () => {
    const pool = createFakePool();
    const store = new MySQLSessionStore(1, pool);
    await call(store, 'set', 'expired-session', { cookie: { expires: new Date(Date.now() - 1000) } });

    assert.equal(await call(store, 'get', 'expired-session'), null);
});
