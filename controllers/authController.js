const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const akunSiswaModel = require('../models/akunSiswaModel');
const { sendDefaultPasswordEmail } = require('../utils/mailer');
const cfg = require('../config/sessionConfig');
const { statusSesiSiswa, statusSesiStaf, pesanTimeout } = require('../middlewares/sessionTimeout');
const temporaryAccessCode = require('../utils/temporaryAccessCode');

const ALASAN_TIMEOUT_VALID = ['idle', 'absolut'];

function regenerateSession(req) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((error) => error ? reject(error) : resolve());
    });
}

async function prosesLoginSiswa(req, res, usernameInput, password) {
    const nisn = String(usernameInput || '').trim();
    const akun = await akunSiswaModel.findForLogin(nisn);

    if (!akun) {
        return res.status(401).render('login', { error: 'Username atau password tidak sesuai.' });
    }

    const passwordCocok = await bcrypt.compare(password, akun.password);

    if (!passwordCocok) {
        const teksPassword = String(password || '');
        console.warn(
            `[LOGIN SISWA] Password salah untuk NISN ${nisn}. ` +
            `Panjang input: ${teksPassword.length}, ` +
            `ada spasi di awal/akhir: ${teksPassword !== teksPassword.trim()}`
        );

        return res.status(401).render('login', { error: 'Username atau password tidak sesuai.' });
    }

    if (akun.status_akun !== 'aktif') {
        return res.status(401).render('login', {
            error: 'Akun Anda sudah dinonaktifkan. Silakan hubungi operator sekolah.'
        });
    }

    await regenerateSession(req);

    const sekarang = Date.now();
    req.session.siswa = {
        id_akun_siswa: akun.id_akun_siswa,
        id_siswa: akun.id_siswa,
        id_periode: akun.id_periode,
        nama: akun.nama,
        nisn: akun.nisn,
        loginAt: sekarang,
        lastActivity: sekarang
    };

    await akunSiswaModel.updateLastLogin(akun.id_akun_siswa);

    res.redirect('/siswa');
}

function tentukanTipe(nilai) {
    return nilai === 'staf' ? 'staf' : 'siswa';
}

const authController = {
    showLoginPage(req, res) {
        let alasan = null;
        let tipe = 'siswa';

        if (req.session.siswa) {
            const status = statusSesiSiswa(req.session.siswa);
            if (status) {
                delete req.session.siswa;
                alasan = status;
                tipe = 'siswa';
            }
        }

        if (req.session.user) {
            const status = statusSesiStaf(req.session.user);
            if (status) {
                delete req.session.user;
                alasan = status;
                tipe = 'staf';
            }
        }

        if (req.session.user) {
            return res.redirect('/dashboard');
        }
        if (req.session.siswa) {
            return res.redirect('/siswa');
        }

        if (!alasan && ALASAN_TIMEOUT_VALID.indexOf(req.query.timeout) !== -1) {
            alasan = req.query.timeout;
            tipe = tentukanTipe(req.query.tipe);
        }

        res.set({
            'Cache-Control': 'no-store, no-cache, must-revalidate, private',
            'Pragma': 'no-cache',
            'Expires': '0'
        });

        res.render('login', { error: alasan ? pesanTimeout(alasan, tipe) : null });
    },
    async processLogin(req, res) {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).render('login', { error: 'Username dan password wajib diisi.' });
        }

        try {
            const user = await userModel.findByUsername(username);

            if (!user) {
                return await prosesLoginSiswa(req, res, username, password);
            }

            const passwordCocok = await bcrypt.compare(password, user.password);

            if (!passwordCocok) {
                return res.status(401).render('login', { error: 'Username atau password tidak sesuai.' });
            }

            const isFirstLogin = user.last_login === null;

            await regenerateSession(req);

            const sekarang = Date.now();
            req.session.user = {
                id_user: user.id_user,
                nama: user.nama,
                username: user.username,
                role: user.role,
                foto_profil: user.foto_profil || null,
                isFirstLogin: isFirstLogin,
                wajibGantiPassword: !!user.wajib_ganti_password,
                loginAt: sekarang,
                lastActivity: sekarang
            };

            await userModel.updateLastLogin(user.id_user);
            await userModel.logActivity(user.id_user, `${user.nama} login ke sistem`);

            res.redirect('/dashboard');

        } catch (error) {
            console.error(error);
            res.render('login', { error: 'Terjadi kesalahan pada server.' });
        }
    },
    logout(req, res) {
        const alasanKirim = req.body.alasan || req.query.alasan;
        const alasan = ALASAN_TIMEOUT_VALID.indexOf(alasanKirim) !== -1 ? alasanKirim : null;

        let tipe = 'siswa';
        if (req.session.user) {
            tipe = 'staf';
        } else if (!req.session.siswa) {
            tipe = tentukanTipe(req.body.tipe || req.query.tipe);
        }

        req.session.destroy(() => {
            res.clearCookie(cfg.SESSION_COOKIE_NAME);
            res.redirect(alasan ? '/login?timeout=' + alasan + (tipe === 'staf' ? '&tipe=staf' : '') : '/login');
        });
    },


    showForgotPasswordPage(req, res) {
        if (req.session.user) {
            return res.redirect('/dashboard');
        }
        res.render('forgot-password', { error: null, success: null });
    },

    async processForgotPassword(req, res) {
        const { email } = req.body;

        try {
            if (!email) {
                return res.render('forgot-password', { error: 'Email wajib diisi.', success: null });
            }

            const user = await userModel.findByEmail(email.trim());

            const pesanSukses = 'Jika email terdaftar, kode akses sementara telah dikirim ke email kamu. Kode berlaku sampai password berhasil diganti. Silakan cek inbox/folder spam.';

            if (!user) {
                return res.render('forgot-password', { error: null, success: pesanSukses });
            }

            const passwordBaru = temporaryAccessCode();
            const hashedPassword = await bcrypt.hash(passwordBaru, 10);

            await userModel.updatePassword(user.id_user, hashedPassword);
            await userModel.setWajibGantiPassword(user.id_user, true);
            await sendDefaultPasswordEmail(user.email, user.nama, passwordBaru);
            await userModel.logActivity(user.id_user, `${user.nama} mereset password lewat "Lupa Password" (dikirim ke email)`);

            res.render('forgot-password', { error: null, success: pesanSukses });
        } catch (error) {
            console.error(error);
            res.render('forgot-password', { error: 'Terjadi kesalahan pada server. Silakan coba lagi.', success: null });
        }
    },

    async processGantiPasswordWajib(req, res) {
        try {
            const { newPassword, confirmPassword } = req.body;
            const id_user = req.session.user.id_user;

            if (!newPassword || !confirmPassword) {
                return res.redirect('/dashboard?error=' + encodeURIComponent('Password baru dan konfirmasi password wajib diisi.'));
            }
            if (newPassword.length < 6) {
                return res.redirect('/dashboard?error=' + encodeURIComponent('Password baru minimal 6 karakter.'));
            }
            if (newPassword !== confirmPassword) {
                return res.redirect('/dashboard?error=' + encodeURIComponent('Konfirmasi password tidak cocok dengan password baru.'));
            }

            const hashedPassword = await bcrypt.hash(newPassword, 10);
            await userModel.updatePassword(id_user, hashedPassword);
            await userModel.setWajibGantiPassword(id_user, false);
            await userModel.logActivity(id_user, `${req.session.user.nama} mengganti password wajib setelah reset`);

            req.session.user.wajibGantiPassword = false;

            res.redirect('/dashboard?success=' + encodeURIComponent('Password berhasil diganti. Selamat menggunakan sistem.'));
        } catch (error) {
            console.error(error);
            res.redirect('/dashboard?error=' + encodeURIComponent('Terjadi kesalahan sistem saat mengganti password.'));
        }
    }
};

module.exports = authController;
