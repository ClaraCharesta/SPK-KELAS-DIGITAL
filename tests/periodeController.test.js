const test = require('node:test');
const assert = require('node:assert/strict');

const periodePath = require.resolve('../models/periodeModel');
const kriteriaPath = require.resolve('../models/kriteriaModel');
const userPath = require.resolve('../models/userModel');
const waspasPath = require.resolve('../models/waspasModel');
const reminderPath = require.resolve('../services/pengingatService');
const periodeModel = {};
const kriteriaModel = {};
const userModel = {};
const waspasModel = {};
const pengingatService = { kirimPengingatHarian: async () => {} };
for (const [path, value] of [[periodePath, periodeModel], [kriteriaPath, kriteriaModel], [userPath, userModel], [waspasPath, waspasModel], [reminderPath, pengingatService]]) {
    require.cache[path] = { id: path, filename: path, loaded: true, exports: value };
}
const controller = require('../controllers/periodeController');

function response() {
    return { redirectedTo: null, redirect(path) { this.redirectedTo = path; return this; } };
}

function req(body = {}, params = {}) {
    return { body, params, session: { user: { id_user: 1 } } };
}

function setup() {
    periodeModel.existsByTahunAjaran = async () => false;
    periodeModel.getTahunAwalTerbesar = async () => null;
    periodeModel.create = async () => 12;
    periodeModel.nonaktifkanAkunPeriodeDitutup = async () => 0;
    periodeModel.sinkronkanDenganTanggal = async () => ({ ditutup: 0, dibuka: 0, akunDinonaktifkan: 0, akunDiaktifkan: 0 });
    kriteriaModel.createDefault = async () => {};
    kriteriaModel.checkBobotSudahFinal = async () => false;
    userModel.logActivity = async () => {};
    waspasModel.isFinal = async () => false;
    waspasModel.invalidateHasilJikaAda = async () => {};
}

function tanggalInput() {
    const today = new Date();
    const start = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
    const end = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
    return { tanggal_mulai: start, tanggal_selesai: end };
}

test('period creation enforces required values, minimum quota, and duplicate year', async () => {
    setup();
    const missing = response();
    await controller.create(req({}), missing);
    assert.match(decodeURIComponent(missing.redirectedTo), /wajib diisi/);

    const quota = response();
    await controller.create(req({ kuota_kelas_digital: 29, ...tanggalInput() }), quota);
    assert.match(decodeURIComponent(quota.redirectedTo), /minimal 30/);

    periodeModel.existsByTahunAjaran = async () => true;
    const duplicate = response();
    await controller.create(req({ kuota_kelas_digital: 30, ...tanggalInput() }), duplicate);
    assert.match(decodeURIComponent(duplicate.redirectedTo), /sudah dibuat/);
});

test('period creation persists current school year, dates, and default criteria', async () => {
    setup();
    const dates = tanggalInput();
    let created = null;
    periodeModel.create = async value => { created = value; return 12; };
    let defaults = null;
    kriteriaModel.createDefault = async id => { defaults = id; };
    const res = response();

    await controller.create(req({ kuota_kelas_digital: 30, ...dates }), res);

    assert.equal(created.tahun_ajaran, `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`);
    assert.equal(created.tanggal_mulai, dates.tanggal_mulai);
    assert.equal(defaults, 12);
    assert.match(res.redirectedTo, /success=/);
});

test('quota update blocks finalized FUCOM weights and saves an allowed quota', async () => {
    setup();
    periodeModel.getAll = async () => [{ id_periode: 12, status_periode: 'aktif' }];
    kriteriaModel.checkBobotSudahFinal = async () => true;
    const blocked = response();
    await controller.updateKuota(req({ id_periode: 12, kuota_kelas_digital: 40 }), blocked);
    assert.match(decodeURIComponent(blocked.redirectedTo), /pembobotan FUCOM sudah dilakukan/);

    kriteriaModel.checkBobotSudahFinal = async () => false;
    let updated = null;
    periodeModel.updateKuota = async (...args) => { updated = args; };
    const allowed = response();
    await controller.updateKuota(req({ id_periode: 12, kuota_kelas_digital: 40 }), allowed);
    assert.deepEqual(updated, [12, 40]);
    assert.match(allowed.redirectedTo, /success=/);
});
