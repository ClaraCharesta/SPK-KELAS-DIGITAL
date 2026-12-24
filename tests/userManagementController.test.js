const test = require('node:test');
const assert = require('node:assert/strict');

const managementPath = require.resolve('../models/userManagementModel');
const userPath = require.resolve('../models/userModel');
const managementModel = {};
const userModel = {};
require.cache[managementPath] = { id: managementPath, filename: managementPath, loaded: true, exports: managementModel };
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: userModel };
const controller = require('../controllers/userManagementController');

function response() {
    return {
        redirectedTo: null,
        redirect(path) { this.redirectedTo = path; return this; }
    };
}

function req(body = {}, params = {}) {
    return { body, params, session: { user: { id_user: 1 } } };
}

test('account creation rejects missing fields and short passwords', async () => {
    const missing = response();
    await controller.create(req({ nama: 'A' }), missing);
    assert.match(decodeURIComponent(missing.redirectedTo), /Semua field wajib diisi/);

    const short = response();
    await controller.create(req({ nama: 'A', username: 'a', email: 'a@gmail.com', password: '123', confirmPassword: '123', role: 'operator' }), short);
    assert.match(decodeURIComponent(short.redirectedTo), /minimal 6 karakter/);
});

test('account creation validates Gmail address, NIP, and duplicate active account', async () => {
    const badEmail = response();
    await controller.create(req({ nama: 'A', username: 'a', email: 'a@example.com', password: '123456', confirmPassword: '123456', role: 'operator' }), badEmail);
    assert.match(decodeURIComponent(badEmail.redirectedTo), /domain @gmail.com/);

    const badNip = response();
    await controller.create(req({ nama: 'A', username: 'a', email: 'a@gmail.com', password: '123456', confirmPassword: '123456', role: 'kepsek', nip: '123' }), badNip);
    assert.match(decodeURIComponent(badNip.redirectedTo), /NIP harus berupa 18 digit/);

    managementModel.getKepsekAktif = async () => null;
    managementModel.checkUsernameExists = async () => true;
    const duplicate = response();
    await controller.create(req({ nama: 'A', username: 'a', email: 'a@gmail.com', password: '123456', confirmPassword: '123456', role: 'operator' }), duplicate);
    assert.match(decodeURIComponent(duplicate.redirectedTo), /Username sudah digunakan/);
});

test('account creation persists valid operator account and logs activity', async () => {
    managementModel.checkUsernameExists = async () => false;
    managementModel.checkEmailExists = async () => false;
    managementModel.checkNipExists = async () => false;
    managementModel.findInactiveByUsername = async () => null;
    managementModel.findInactiveByEmail = async () => null;
    let created = null;
    managementModel.createUser = async (...args) => { created = args; };
    let logged = null;
    userModel.logActivity = async (...args) => { logged = args; };
    const res = response();

    await controller.create(req({ nama: 'Guru', username: 'guru', email: 'guru@gmail.com', password: '123456', confirmPassword: '123456', role: 'operator', nip: '' }), res);

    assert.equal(created[0], 'Guru');
    assert.equal(created[5], null);
    assert.equal(logged[0], 1);
    assert.match(res.redirectedTo, /success=/);
});

test('account reset sets forced password change and records target account', async () => {
    let updated = null;
    managementModel.updatePassword = async (...args) => { updated = args; };
    managementModel.getUserById = async () => ({ nama: 'Target' });
    let required = null;
    userModel.setWajibGantiPassword = async (...args) => { required = args; };
    userModel.logActivity = async () => {};
    const res = response();

    await controller.resetPassword(req({ id_user: 8, newPassword: 'new-pass' }), res);

    assert.deepEqual(updated, [8, 'new-pass']);
    assert.deepEqual(required, [8, true]);
    assert.match(res.redirectedTo, /success=/);
});

test('account update enforces role and changes password only when supplied', async () => {
    managementModel.getUserById = async () => ({ id_user: 8, role: 'operator', status_aktif: true });
    managementModel.checkEmailExists = async () => false;
    managementModel.checkNipExists = async () => false;
    let updateArgs = null;
    managementModel.updateUser = async (...args) => { updateArgs = args; };
    let newPassword = false;
    managementModel.updatePassword = async () => { newPassword = true; };
    userModel.setWajibGantiPassword = async () => {};
    userModel.logActivity = async () => {};
    const res = response();

    await controller.update(req({ id_user: 8, nama: 'Guru', username: 'guru', email: 'guru@gmail.com', role: 'operator', nip: '' }), res);

    assert.equal(updateArgs[0], 8);
    assert.equal(newPassword, false);
    assert.match(res.redirectedTo, /success=/);
});

test('account status toggle and delete delegate model actions', async () => {
    managementModel.getUserById = async () => ({ id_user: 9, nama: 'Guru', role: 'operator', status_aktif: true });
    let toggled = 0;
    let deleted = 0;
    managementModel.toggleStatus = async () => { toggled++; };
    managementModel.deleteUser = async () => { deleted++; };
    userModel.logActivity = async () => {};

    const toggleRes = response();
    await controller.toggleStatus(req({}, { id_user: 9 }), toggleRes);
    const deleteRes = response();
    await controller.delete(req({}, { id_user: 9 }), deleteRes);

    assert.equal(toggled, 1);
    assert.equal(deleted, 1);
    assert.match(toggleRes.redirectedTo, /success=/);
    assert.match(deleteRes.redirectedTo, /success=/);
});
