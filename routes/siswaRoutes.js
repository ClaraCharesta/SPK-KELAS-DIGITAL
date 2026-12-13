const express = require('express');
const router = express.Router();

const portalSiswaController = require('../controllers/portalSiswaController');

const {
    isSiswa,
    wajibGantiPasswordSiswa
} = require('../middlewares/siswaMiddleware');

router.use(
    isSiswa,
    wajibGantiPasswordSiswa
);

router.get('/', portalSiswaController.index);

router.get('/ganti-password', portalSiswaController.tampilGantiPassword);
router.post('/ganti-password', portalSiswaController.prosesGantiPassword);

router.get('/form', portalSiswaController.tampilForm);
router.post('/form', portalSiswaController.submitForm);

router.get('/tolak', portalSiswaController.tolakLangkah1);
router.post('/tolak/langkah-1', portalSiswaController.prosesLangkah1);
router.get('/tolak/langkah-2', portalSiswaController.tolakLangkah2);
router.post('/tolak/konfirmasi', portalSiswaController.prosesTolak);

module.exports = router;