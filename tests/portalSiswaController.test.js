const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');

const akunPath = require.resolve('../models/akunSiswaModel');
const waspasPath = require.resolve('../models/waspasModel');
const akunSiswaModel = {};
const waspasModel = {};
require.cache[akunPath] = { id: akunPath, filename: akunPath, loaded: true, exports: akunSiswaModel };
require.cache[waspasPath] = { id: waspasPath, filename: waspasPath, loaded: true, exports: waspasModel };
const controller = require('../controllers/portalSiswaController');

function response() {
    return {
        statusCode: 200,
        redirectedTo: null,
        rendered: null,
        renderData: null,
        headers: {},
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        render(view, data) { this.rendered = view; this.renderData = data; return this; },
        send(body) { this.body = body; return this; },
        set(headers) { Object.assign(this.headers, headers); }
    };
}

function activeStudent(overrides = {}) {
    return {
        id_akun_siswa: 4, id_siswa: 9, id_periode: 2, username: '123456', nisn: '123456',
        status_akun: 'aktif', status_periode: 'aktif', status_minat: 'berminat',
        wajib_ganti_password: true, hasil_final: false, ...overrides
    };
}

function req(body = {}, akun = activeStudent()) {
    return { body, query: {}, akunSiswa: akun, session: { siswa: { id_siswa: 9 } } };
}

test('student form renders only for active and interested student and disables cache', async () => {
    akunSiswaModel.findDetailByIdSiswa = async () => activeStudent();
    akunSiswaModel.getJawaban = async () => ({});
    const res = response();
    await controller.tampilForm(req(), res);

    assert.equal(res.rendered, 'siswa/form-skala');
    assert.equal(res.headers['Cache-Control'], 'no-store, no-cache, must-revalidate, private');
});

test('student form rejects an answer outside scale 1 to 5 and saves complete answers', async () => {
    akunSiswaModel.findDetailByIdSiswa = async () => activeStudent();
    const invalidRes = response();
    await controller.submitForm(req({ minat: '6' }), invalidRes);
    assert.match(decodeURIComponent(invalidRes.redirectedTo), /skala 1 sampai 5/);

    let saved = null;
    let invalidated = null;
    akunSiswaModel.simpanJawaban = async (...args) => { saved = args; };
    waspasModel.invalidateHasilJikaAda = async id => { invalidated = id; };
    const validRes = response();
    await controller.submitForm(req({ minat: '5', perangkat: '4', kuota: '3', literasi: '2' }), validRes);

    assert.equal(saved[0], 9);
    assert.equal(saved[1], 2);
    assert.equal(Object.keys(saved[2]).length, 4);
    assert.equal(invalidated, 2);
    assert.match(validRes.redirectedTo, /\/siswa$/);
});

test('student agreement changes interest and invalidates existing ranking', async () => {
    akunSiswaModel.findDetailByIdSiswa = async () => activeStudent({ status_minat: 'belum_respon' });
    akunSiswaModel.setBerminat = async () => true;
    let invalidated = false;
    waspasModel.invalidateHasilJikaAda = async () => { invalidated = true; };
    const res = response();
    await controller.setuju(req({}, activeStudent({ status_minat: 'belum_respon' })), res);

    assert.equal(invalidated, true);
    assert.equal(res.redirectedTo, '/siswa/form');
});

test('student password update rejects short and mismatched values', async () => {
    const detail = activeStudent({ password: await bcrypt.hash('old-password', 4) });
    const shortReq = req({ password_lama: 'old-password', password_baru: 'short', konfirmasi_password: 'short' }, detail);
    const short = response();
    await controller.prosesGantiPassword(shortReq, short);
    assert.match(shortReq.session.siswaFlash.error, /minimal 8 karakter/);

    const mismatchReq = req({ password_lama: 'old-password', password_baru: 'long-password', konfirmasi_password: 'different-password' }, detail);
    const mismatch = response();
    await controller.prosesGantiPassword(mismatchReq, mismatch);
    assert.match(mismatchReq.session.siswaFlash.error, /Konfirmasi password/);
});

test('student password update stores bcrypt hash and clears mandatory-change flag', async () => {
    const detail = activeStudent({ password: await bcrypt.hash('old-password', 4) });
    let stored = null;
    akunSiswaModel.updatePasswordSendiri = async (...args) => { stored = args; };
    const res = response();
    await controller.prosesGantiPassword(req({ password_lama: 'old-password', password_baru: 'brand-new-password', konfirmasi_password: 'brand-new-password' }, detail), res);

    assert.equal(stored[0], 4);
    assert.equal(await bcrypt.compare('brand-new-password', stored[1]), true);
    assert.equal(res.redirectedTo, '/siswa');
});
