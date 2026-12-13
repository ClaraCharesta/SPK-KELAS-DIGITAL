const express = require('express');
const router = express.Router();
const akunSiswaController = require('../controllers/akunSiswaController');

function hanyaAdminOperator(req, res, next) {
    const user = req.session && req.session.user;

    if (!user) {
        return res.redirect('/login');
    }

    if (!['admin', 'operator'].includes(user.role)) {
        return res.status(403).send('Akses ditolak.');
    }

    next();
}

router.get(
    '/kartu',
    hanyaAdminOperator,
    akunSiswaController.kartuSemua
);

router.get(
    '/:id/kartu',
    hanyaAdminOperator,
    akunSiswaController.kartuSatu
);

router.post(
    '/generate',
    hanyaAdminOperator,
    akunSiswaController.generate
);

router.post(
    '/:id_siswa/reset-password',
    hanyaAdminOperator,
    akunSiswaController.resetPassword
);

module.exports = router;