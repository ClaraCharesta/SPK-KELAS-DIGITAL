const express = require('express');
const router = express.Router();
const { isAuthenticated, checkRole } = require('../middlewares/authMiddleware');
const dashboardController = require('../controllers/dashboardController');
const userManagementController = require('../controllers/userManagementController');
const periodeController = require('../controllers/periodeController');
const kriteriaController = require('../controllers/kriteriaController');
const logController = require('../controllers/logController');
const riwayatController = require('../controllers/riwayatController');
const cekLock = require('../middlewares/lockMiddleware');
const siswaController = require('../controllers/siswaController');
const upload = require('../middlewares/uploadMiddleware');
const validateFileSignature = require('../middlewares/fileSignatureMiddleware');
const { verifyMultipartCsrf } = require('../middlewares/csrfProtection');


router.use(isAuthenticated, checkRole('admin'));

router.get('/dashboard', dashboardController.showAdminDashboard);

router.get('/akun-admin', userManagementController.index);
router.post('/akun-admin/create', userManagementController.create);
router.post('/akun-admin/update', userManagementController.update);
router.post('/akun-admin/reset-password', userManagementController.resetPassword);
router.post('/akun-admin/toggle-status/:id_user', userManagementController.toggleStatus);
router.post('/akun-admin/delete/:id_user', userManagementController.delete);
router.get('/periode', periodeController.index);
router.post('/periode/create', periodeController.create);
router.post('/periode/update', periodeController.update);
router.post('/periode/delete/:id_periode', periodeController.delete);

router.get('/kriteria', kriteriaController.index);

router.post('/kriteria/create', cekLock, kriteriaController.create);
router.post('/kriteria/update', cekLock, kriteriaController.update);
router.post('/kriteria/delete/:id_kriteria', cekLock, kriteriaController.delete);

router.get('/siswa/template', siswaController.downloadTemplate);
router.get('/siswa', siswaController.index);
router.post('/siswa/create', cekLock, siswaController.create);
router.post('/siswa/update', cekLock, siswaController.update);
router.post('/siswa/delete/:id_siswa', cekLock, siswaController.delete);
router.post('/siswa/hapus-massal', siswaController.hapusMassal);
router.post('/siswa/import', cekLock, upload.single('fileExcel'), verifyMultipartCsrf, validateFileSignature, siswaController.importExcel);


router.post('/periode/update-kuota', periodeController.updateKuota);
router.get('/log', logController.index);
router.get('/riwayat', riwayatController.index);
router.get('/riwayat/:id_periode', riwayatController.detail);

module.exports = router;
