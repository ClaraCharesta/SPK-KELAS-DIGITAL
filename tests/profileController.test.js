const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');

const userPath = require.resolve('../models/userModel');
const userModel = {};
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: userModel };
const controller = require('../controllers/profileController');

function response() {
    return {
        statusCode: 200,
        redirectedTo: null,
        rendered: null,
        renderData: null,
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        render(view, data) { this.rendered = view; this.renderData = data; return this; },
        send(body) { this.body = body; return this; }
    };
}

function req(body = {}) {
    return { body, query: {}, session: { user: { id_user: 2, nama: 'Before', foto_profil: null } } };
}

test('profile page renders current user data', async () => {
    userModel.getById = async () => ({ id_user: 2, nama: 'User' });
    const res = response();
    await controller.index(req(), res);
    assert.equal(res.rendered, 'shared/profile');
    assert.equal(res.renderData.userData.nama, 'User');
});

test('profile name update rejects blank name and trims valid name', async () => {
    const blank = response();
    await controller.updateNama(req({ nama: '   ' }), blank);
    assert.match(decodeURIComponent(blank.redirectedTo), /Nama tidak boleh kosong/);

    let updated = null;
    userModel.updateProfile = async (...args) => { updated = args; };
    const validReq = req({ nama: '  Nama Baru  ' });
    const valid = response();
    await controller.updateNama(validReq, valid);
    assert.deepEqual(updated, [2, 'Nama Baru']);
    assert.equal(validReq.session.user.nama, 'Nama Baru');
    assert.match(valid.redirectedTo, /success=/);
});

test('profile password update rejects wrong old password and confirmation mismatch', async () => {
    userModel.getById = async () => ({ password: await bcrypt.hash('old-password', 4) });
    const wrong = response();
    await controller.updatePassword(req({ password_lama: 'wrong', password_baru: 'new-pass', konfirmasi_password: 'new-pass' }), wrong);
    assert.match(decodeURIComponent(wrong.redirectedTo), /Password lama tidak sesuai/);

    const mismatch = response();
    await controller.updatePassword(req({ password_lama: 'old-password', password_baru: 'new-pass', konfirmasi_password: 'other-pass' }), mismatch);
    assert.match(decodeURIComponent(mismatch.redirectedTo), /Konfirmasi password baru tidak cocok/);
});

test('profile password update hashes and stores a valid new password', async () => {
    userModel.getById = async () => ({ password: await bcrypt.hash('old-password', 4) });
    let hash = null;
    userModel.updatePassword = async (id, value) => { hash = { id, value }; };
    const res = response();
    await controller.updatePassword(req({ password_lama: 'old-password', password_baru: 'new-password', konfirmasi_password: 'new-password' }), res);

    assert.equal(hash.id, 2);
    assert.equal(await bcrypt.compare('new-password', hash.value), true);
    assert.match(res.redirectedTo, /success=/);
});

test('profile photo actions reject missing photo and missing existing photo', async () => {
    const update = response();
    await controller.updateFoto(req(), update);
    assert.match(decodeURIComponent(update.redirectedTo), /pilih foto/);

    userModel.getById = async () => ({ foto_profil: null });
    const remove = response();
    await controller.hapusFoto(req(), remove);
    assert.match(decodeURIComponent(remove.redirectedTo), /Tidak ada foto/);
});
