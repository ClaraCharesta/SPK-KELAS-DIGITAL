const crypto = require('crypto');
const fs = require('fs/promises');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function ensureToken(req, res) {
    if (!req.session) return null;
    if (!req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }
    res.locals.csrfToken = req.session.csrfToken;
    return req.session.csrfToken;
}

function tokenMatches(supplied, expected) {
    if (typeof supplied !== 'string' || typeof expected !== 'string') return false;
    const submitted = Buffer.from(supplied);
    const stored = Buffer.from(expected);
    return submitted.length === stored.length && crypto.timingSafeEqual(submitted, stored);
}

function reject(req, res) {
    if (req.file && req.file.path) {
        fs.unlink(req.file.path).catch(() => {});
    }

    if (req.accepts('json')) {
        return res.status(403).json({ error: 'Token keamanan tidak valid. Muat ulang halaman lalu coba lagi.' });
    }
    return res.status(403).send('Token keamanan tidak valid. Muat ulang halaman lalu coba lagi.');
}

function csrfProtection(req, res, next) {
    const expected = ensureToken(req, res);
    if (SAFE_METHODS.has(req.method)) return next();

    if (req.is('multipart/form-data')) return next();

    const supplied = req.get('X-CSRF-Token') || (req.body && req.body._csrf);
    if (!tokenMatches(supplied, expected)) return reject(req, res);
    return next();
}

function verifyMultipartCsrf(req, res, next) {
    const expected = req.session && req.session.csrfToken;
    const supplied = req.get('X-CSRF-Token') || (req.body && req.body._csrf);
    if (!tokenMatches(supplied, expected)) return reject(req, res);
    return next();
}

module.exports = { csrfProtection, verifyMultipartCsrf };
