const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        const username = String((req.body && req.body.username) || '').trim().toLowerCase();
        return username || 'kosong';
    },
    handler: (req, res) => {
        res.status(429).render('login', {
            error: 'Terlalu banyak percobaan login untuk akun ini. Coba lagi dalam 15 menit.'
        });
    }
});

module.exports = { loginLimiter };
