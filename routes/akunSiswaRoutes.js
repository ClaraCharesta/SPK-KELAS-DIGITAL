const express = require('express');
const router = express.Router();
const akunSiswaController = require('../controllers/akunSiswaController');

function hanyaAdmin(req, res, next) {
    const user = req.session && req.session.user;

    if (!user) {
        return res.redirect('/login');
    }

    if (user.role !== 'admin') {
        return res.status(403).send('Akses ditolak.');
    }

    next();
}

router.get(
    '/kartu',
    hanyaAdmin,
    akunSiswaController.kartuSemua
);

router.get(
    '/:id/kartu',
    hanyaAdmin,
    akunSiswaController.kartuSatu
);

router.post(
    '/generate',
    hanyaAdmin,
    akunSiswaController.generate
);

router.post(
    '/:id_siswa/reset-password',
    hanyaAdmin,
    akunSiswaController.resetPassword
);

module.exports = router;
