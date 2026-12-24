process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'unit-test-session-secret-32-characters-minimum';

const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');

const userPath = require.resolve('../models/userModel');
const siswaPath = require.resolve('../models/akunSiswaModel');
const mailerPath = require.resolve('../utils/mailer');
const timeoutPath = require.resolve('../middlewares/sessionTimeout');
const userModel = {};
const akunSiswaModel = {};
const mailMessages = [];
const mailer = { sendDefaultPasswordEmail: async (...args) => { mailMessages.push(args); } };
const sessionTimeout = {
    statusSesiSiswa: () => null,
    statusSesiStaf: () => null,
    pesanTimeout: () => 'timeout'
};
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: userModel };
require.cache[siswaPath] = { id: siswaPath, filename: siswaPath, loaded: true, exports: akunSiswaModel };
require.cache[mailerPath] = { id: mailerPath, filename: mailerPath, loaded: true, exports: mailer };
require.cache[timeoutPath] = { id: timeoutPath, filename: timeoutPath, loaded: true, exports: sessionTimeout };
const authController = require('../controllers/authController');

function response() {
    return {
        statusCode: 200,
        redirectedTo: null,
        rendered: null,
        renderData: null,
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        render(view, data) { this.rendered = view; this.renderData = data; return this; },
        clearCookie(name) { this.clearedCookie = name; }
    };
}

function request(body = {}) {
    return {
        body,
        query: {},
        session: {
            regenerate(callback) { this.regenerated = true; callback(); },
            destroy(callback) { this.destroyed = true; callback(); }
        }
    };
}

test('staff login accepts matching bcrypt password and regenerates session', async () => {
    const hash = await bcrypt.hash('ValidPass123', 4);
    userModel.findByUsername = async () => ({
        id_user: 10, nama: 'Admin', username: 'admin', password: hash,
        role: 'admin', last_login: null, wajib_ganti_password: true
    });
    userModel.updateLastLogin = async () => {};
    userModel.logActivity = async () => {};
    const req = request({ username: 'admin', password: 'ValidPass123' });
    const res = response();

    await authController.processLogin(req, res);

    assert.equal(req.session.regenerated, true);
    assert.equal(req.session.user.id_user, 10);
    assert.equal(req.session.user.wajibGantiPassword, true);
    assert.equal(res.redirectedTo, '/dashboard');
});

test('staff login rejects an incorrect password with generic error', async () => {
    userModel.findByUsername = async () => ({ id_user: 10, password: await bcrypt.hash('right-pass', 4) });
    const req = request({ username: 'admin', password: 'wrong-pass' });
    const res = response();

    await authController.processLogin(req, res);

    assert.equal(res.statusCode, 401);
    assert.match(res.renderData.error, /Username atau password tidak sesuai/);
    assert.equal(req.session.regenerated, undefined);
});

test('student login accepts a valid account and creates a student session', async () => {
    userModel.findByUsername = async () => null;
    akunSiswaModel.findForLogin = async () => ({
        id_akun_siswa: 3, id_siswa: 7, id_periode: 5, nama: 'Siswa', nisn: '123',
        password: await bcrypt.hash('SiswaPass1', 4), status_akun: 'aktif'
    });
    akunSiswaModel.updateLastLogin = async () => {};
    const req = request({ username: '123', password: 'SiswaPass1' });
    const res = response();

    await authController.processLogin(req, res);

    assert.equal(req.session.siswa.id_siswa, 7);
    assert.equal(req.session.regenerated, true);
    assert.equal(res.redirectedTo, '/siswa');
});

test('forgot password uses the same response for unknown email', async () => {
    userModel.findByEmail = async () => null;
    const res = response();
    await authController.processForgotPassword({ body: { email: 'unknown@example.test' } }, res);

    assert.equal(res.rendered, 'forgot-password');
    assert.match(res.renderData.success, /Jika email terdaftar/);
    assert.equal(mailMessages.length, 0);
});

test('forgot password hashes a temporary credential, requires replacement, and sends email', async () => {
    mailMessages.length = 0;
    userModel.findByEmail = async () => ({ id_user: 11, email: 'user@example.test', nama: 'User' });
    userModel.updatePassword = async (id, hash) => { userModel.savedHash = { id, hash }; };
    userModel.setWajibGantiPassword = async (id, value) => { userModel.requiredChange = { id, value }; };
    userModel.logActivity = async () => {};
    const res = response();

    await authController.processForgotPassword({ body: { email: 'user@example.test' } }, res);

    assert.equal(userModel.savedHash.id, 11);
    assert.match(userModel.savedHash.hash, /^\$2[aby]\$/);
    assert.deepEqual(userModel.requiredChange, { id: 11, value: true });
    assert.equal(mailMessages.length, 1);
    assert.equal(mailMessages[0][0], 'user@example.test');
    assert.equal(res.renderData.error, null);
});

test('logout destroys session, clears cookie, and redirects to login', () => {
    const req = request();
    const res = response();
    authController.logout(req, res);

    assert.equal(req.session.destroyed, true);
    assert.equal(res.clearedCookie, 'connect.sid');
    assert.equal(res.redirectedTo, '/login');
});
