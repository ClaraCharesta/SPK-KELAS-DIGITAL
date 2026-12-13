const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middlewares/authMiddleware');
const profileController = require('../controllers/profileController');
const uploadFoto = require('../middlewares/uploadFotoMiddleware');
const validateFileSignature = require('../middlewares/fileSignatureMiddleware');
const { verifyMultipartCsrf } = require('../middlewares/csrfProtection');

router.use(isAuthenticated);

router.get('/profile', profileController.index);
router.post('/profile/update-nama', profileController.updateNama);
router.post('/profile/update-password', profileController.updatePassword);
router.post('/profile/update-foto', uploadFoto.single('foto'), verifyMultipartCsrf, validateFileSignature, profileController.updateFoto);
router.post('/profile/hapus-foto', profileController.hapusFoto);

module.exports = router;
