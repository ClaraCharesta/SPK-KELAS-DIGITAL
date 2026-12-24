const test = require('node:test');
const assert = require('node:assert/strict');

const paths = {
    siswa: require.resolve('../models/siswaModel'),
    user: require.resolve('../models/userModel'),
    periode: require.resolve('../models/periodeModel'),
    akun: require.resolve('../models/akunSiswaModel'),
    waspas: require.resolve('../models/waspasModel'),
    template: require.resolve('../utils/templateGenerator'),
    lock: require.resolve('../utils/lockHelper'),
    bobot: require.resolve('../utils/bobotHelper')
};
const siswaModel = {};
const userModel = {};
const periodeModel = {};
const akunSiswaModel = {};
const waspasModel = {};
let locked = false;
let bobotFinal = true;
for (const [key, value] of Object.entries({ siswa: siswaModel, user: userModel, periode: periodeModel, akun: akunSiswaModel, waspas: waspasModel })) {
    require.cache[paths[key]] = { id: paths[key], filename: paths[key], loaded: true, exports: value };
}
require.cache[paths.template] = { id: paths.template, filename: paths.template, loaded: true, exports: { generateTemplateSiswa: async () => {} } };
require.cache[paths.lock] = { id: paths.lock, filename: paths.lock, loaded: true, exports: { cekTerkunci: async () => locked } };
require.cache[paths.bobot] = { id: paths.bobot, filename: paths.bobot, loaded: true, exports: { cekBobotFinal: async () => bobotFinal } };
const controller = require('../controllers/siswaController');

function response() {
    return { redirectedTo: null, redirect(path) { this.redirectedTo = path; return this; } };
}

function req(body = {}) {
    return { body, session: { user: { id_user: 1 } } };
}

function ready() {
    periodeModel.getActivePeriode = async () => ({ id_periode: 4, tanggal_mulai: '2020-01-01' });
    siswaModel.checkNisnExists = async () => false;
    siswaModel.createSiswa = async () => {};
    userModel.logActivity = async () => {};
    waspasModel.invalidateHasilJikaAda = async () => {};
    locked = false;
    bobotFinal = true;
}

const validData = {
    nisn: '1234567890', nama: 'Siti Aminah', jenis_kelamin: 'P', sekolah_asal: 'SMPN 1 Padang',
    pekerjaan_ayah: '', pekerjaan_ibu: '', status_pip_pkh: 'ya'
};

test('student create is blocked before FUCOM weights are final', async () => {
    ready();
    bobotFinal = false;
    const res = response();
    await controller.create(req(validData), res);
    assert.match(decodeURIComponent(res.redirectedTo), /pembobotan FUCOM/);
});

test('student create validates required gender and ten digit NISN', async () => {
    ready();
    const noGender = response();
    await controller.create(req({ ...validData, jenis_kelamin: '' }), noGender);
    assert.match(decodeURIComponent(noGender.redirectedTo), /jenis kelamin/);

    const invalidNisn = response();
    await controller.create(req({ ...validData, nisn: '123' }), invalidNisn);
    assert.match(decodeURIComponent(invalidNisn.redirectedTo), /tepat 10 digit/);
});

test('student create rejects prohibited school level and duplicate NISN', async () => {
    ready();
    const school = response();
    await controller.create(req({ ...validData, sekolah_asal: 'SMAN 1 Padang' }), school);
    assert.match(decodeURIComponent(school.redirectedTo), /SMA\/SMK\/MA tidak diterima/);

    siswaModel.checkNisnExists = async () => true;
    const duplicate = response();
    await controller.create(req(validData), duplicate);
    assert.match(decodeURIComponent(duplicate.redirectedTo), /sudah terdaftar/);
});

test('student create normalizes optional fields and invalidates old ranking', async () => {
    ready();
    let created = null;
    let invalidated = null;
    siswaModel.createSiswa = async data => { created = data; };
    waspasModel.invalidateHasilJikaAda = async id => { invalidated = id; };
    const res = response();

    await controller.create(req(validData), res);

    assert.equal(created.id_periode, 4);
    assert.equal(created.pekerjaan_ayah, 'Tidak bekerja');
    assert.equal(created.status_pip_pkh, true);
    assert.equal(invalidated, 4);
    assert.match(res.redirectedTo, /success=/);
});

test('student update refuses records outside the active period and accepts valid record', async () => {
    ready();
    siswaModel.getSiswaById = async () => null;
    const missing = response();
    await controller.update(req({ ...validData, id_siswa: 5 }), missing);
    assert.match(decodeURIComponent(missing.redirectedTo), /tidak ditemukan pada periode aktif/);

    siswaModel.getSiswaById = async () => ({ id_siswa: 5, id_periode: 4, nisn: '1234567890' });
    siswaModel.updateSiswa = async () => {};
    let invalidated = false;
    waspasModel.invalidateHasilJikaAda = async () => { invalidated = true; };
    const updated = response();
    await controller.update(req({ ...validData, id_siswa: 5 }), updated);
    assert.equal(invalidated, true);
    assert.match(updated.redirectedTo, /success=/);
});
