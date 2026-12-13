const rateLimit = require('express-rate-limit');

const loginIpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Terlalu banyak permintaan login dari jaringan ini. Coba lagi nanti.'
});

const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => res.status(429).render('forgot-password', {
        error: 'Terlalu banyak permintaan reset. Coba lagi dalam 15 menit.',
        success: null
    })
});

module.exports = { loginIpLimiter, forgotPasswordLimiter };
