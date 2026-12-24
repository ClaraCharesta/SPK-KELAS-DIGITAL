const express = require('express');
const router = express.Router();
const { isAuthenticated, checkRole } = require('../middlewares/authMiddleware');
const dashboardController = require('../controllers/dashboardController');
const upload = require('../middlewares/uploadMiddleware');
const validateFileSignature = require('../middlewares/fileSignatureMiddleware');
const { verifyMultipartCsrf } = require('../middlewares/csrfProtection');
const kriteriaController = require('../controllers/kriteriaController');
const fucomController = require('../controllers/fucomController');
const nilaiController = require('../controllers/nilaiController');
const waspasController = require('../controllers/waspasController');
const laporanController = require('../controllers/laporanController');
const siswaController = require('../controllers/siswaController');
const cekLock = require('../middlewares/lockMiddleware');

router.use(isAuthenticated, checkRole('operator'));
router.get('/dashboard', dashboardController.showOperatorDashboard);
router.get('/kriteria', kriteriaController.indexReadOnly);
router.get('/siswa', siswaController.index);
router.post('/siswa/minat', cekLock, siswaController.ubahMinat);
router.post('/siswa/minat-massal', cekLock, siswaController.ubahMinatMassal);

router.get('/nilai/template', nilaiController.downloadTemplate);
router.post('/nilai/import', cekLock, upload.single('fileExcel'), verifyMultipartCsrf, validateFileSignature, nilaiController.importNilai);
router.get('/nilai', nilaiController.index);
router.get('/nilai/:id_siswa', nilaiController.showForm);
router.post('/nilai/:id_siswa/save', cekLock, nilaiController.saveNilai);

router.get('/fucom', fucomController.index);
router.post('/fucom/input', cekLock, fucomController.hitungBobot);
router.post('/fucom/hapus', cekLock, fucomController.hapusResponden);
router.post('/fucom/hitung', cekLock, fucomController.hitungBobot);
router.post('/fucom/finalisasi', cekLock, fucomController.finalisasiBobot);
router.post('/fucom/edit', fucomController.editInput);

router.get('/waspas', waspasController.index);
router.post('/waspas/hitung', waspasController.hitung);
router.post('/waspas/keputusan', waspasController.simpanKeputusan);
router.post('/waspas/hapus', waspasController.hapusHasil);
router.post('/waspas/finalisasi', waspasController.finalisasi);

router.get('/laporan', laporanController.index);
router.get('/laporan/unduh', laporanController.unduhPDF);

module.exports = router;
