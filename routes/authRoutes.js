const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middlewares/authMiddleware');
const { loginLimiter } = require('../middlewares/loginLimiter');
const { loginIpLimiter, forgotPasswordLimiter } = require('../middlewares/requestLimiters');

router.get('/', (req, res) => {
    res.redirect('/login');
});

router.get('/login', authController.showLoginPage);
router.post('/login', loginIpLimiter, loginLimiter, authController.processLogin);
router.post('/logout', authController.logout);

router.get('/forgot-password', authController.showForgotPasswordPage);
router.post('/forgot-password', forgotPasswordLimiter, authController.processForgotPassword);

router.get('/dashboard', isAuthenticated, (req, res) => {
    const role = req.session.user.role;

    if (role === 'admin') return res.redirect('/admin/dashboard');
    if (role === 'operator') return res.redirect('/operator/dashboard');
    if (role === 'kepsek') return res.redirect('/kepsek/dashboard');

    return res.status(403).send('Role akun tidak dikenali.');
});

module.exports = router;
