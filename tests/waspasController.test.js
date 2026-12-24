const test = require('node:test');
const assert = require('node:assert/strict');

const waspasPath = require.resolve('../models/waspasModel');
const periodePath = require.resolve('../models/periodeModel');
const userPath = require.resolve('../models/userModel');
const lockPath = require.resolve('../utils/lockHelper');
const waspasModel = {};
const periodeModel = {};
const userModel = {};
let locked = false;
require.cache[waspasPath] = { id: waspasPath, filename: waspasPath, loaded: true, exports: waspasModel };
require.cache[periodePath] = { id: periodePath, filename: periodePath, loaded: true, exports: periodeModel };
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: userModel };
require.cache[lockPath] = { id: lockPath, filename: lockPath, loaded: true, exports: { cekTerkunci: async () => locked } };
const controller = require('../controllers/waspasController');

function response() {
    return {
        statusCode: 200,
        redirectedTo: null,
        rendered: null,
        renderData: null,
        body: null,
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        render(view, data) { this.rendered = view; this.renderData = data; return this; },
        send(body) { this.body = body; return this; }
    };
}

function setActivePeriod(overrides = {}) {
    periodeModel.getActivePeriode = async () => ({
        id_periode: 3,
        tanggal_mulai: '2020-01-01',
        kuota_kelas_digital: 1,
        ...overrides
    });
}

function setReadyData(overrides = {}) {
    waspasModel.checkDataLengkap = async () => ({
        totalBobot: 1, totalSiswa: 2, bisaHitung: true, ...overrides
    });
    waspasModel.getSiswaWithNilai = async () => [
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 10 } },
        { id_siswa: 2, nama: 'Budi', nilai: { 1: 5 } }
    ];
    waspasModel.getKriteria = async () => [{ id_kriteria: 1, nama_kriteria: 'Nilai', jenis: 'benefit' }];
    waspasModel.getBobot = async () => [{ id_kriteria: 1, nilai_bobot: 1 }];
    waspasModel.saveHasil = async () => {};
    userModel.logActivity = async () => {};
}

test('WASPAS index renders no-period state without querying ranking data', async () => {
    periodeModel.getActivePeriode = async () => null;
    const res = response();
    await controller.index({ session: { user: { id_user: 1 } }, query: {} }, res);

    assert.equal(res.rendered, 'operator/waspas');
    assert.equal(res.renderData.cekData, null);
    assert.match(res.renderData.error, /Belum ada periode/);
});

test('WASPAS index provides calculated detail for a complete active period', async () => {
    setActivePeriod();
    setReadyData();
    waspasModel.getHasilRanking = async () => [{ id_siswa: 1, ranking: 1 }];
    const res = response();
    await controller.index({ session: { user: { id_user: 1 } }, query: {} }, res);

    assert.equal(res.renderData.detailPerhitungan.hasil.length, 2);
    assert.equal(res.renderData.infoSeri.kuota, 1);
});

test('WASPAS calculate rejects finalized period', async () => {
    setActivePeriod();
    locked = true;
    const res = response();
    await controller.hitung({ session: { user: { id_user: 1 } } }, res);
    locked = false;

    assert.match(decodeURIComponent(res.redirectedTo), /Perhitungan terkunci/);
});

test('WASPAS calculate rejects missing weights, students, quota excess, and incomplete values', async () => {
    setActivePeriod();
    locked = false;
    const cases = [
        [{ totalBobot: 0, totalSiswa: 2, bisaHitung: true }, /Bobot kriteria belum dihitung/],
        [{ totalBobot: 1, totalSiswa: 0, bisaHitung: true }, /Belum ada siswa/],
        [{ totalBobot: 1, totalSiswa: 1, bisaHitung: true }, /harus lebih banyak dari kuota/],
        [{ totalBobot: 1, totalSiswa: 2, bisaHitung: false }, /seluruh siswa berminat memiliki nilai lengkap/]
    ];

    for (const [data, expected] of cases) {
        waspasModel.checkDataLengkap = async () => data;
        const res = response();
        await controller.hitung({ session: { user: { id_user: 1 } } }, res);
        assert.match(decodeURIComponent(res.redirectedTo), expected);
    }
});

test('WASPAS calculate saves ranking and logs activity when data passes all gates', async () => {
    setActivePeriod();
    setReadyData();
    locked = false;
    let saved = null;
    waspasModel.saveHasil = async (...args) => { saved = args; };
    let logged = null;
    userModel.logActivity = async (...args) => { logged = args; };
    const res = response();

    await controller.hitung({ session: { user: { id_user: 1 } } }, res);

    assert.equal(saved[0], 3);
    assert.equal(saved[1].length, 2);
    assert.equal(logged[0], 1);
    assert.match(res.redirectedTo, /success=/);
});

test('WASPAS calculate maps finalization race to a specific user error', async () => {
    setActivePeriod();
    setReadyData();
    waspasModel.saveHasil = async () => { throw new Error('PERIODE_FINAL'); };
    const res = response();
    await controller.hitung({ session: { user: { id_user: 1 } } }, res);

    assert.match(decodeURIComponent(res.redirectedTo), /sudah difinalisasi/);
});

test('WASPAS delete removes results when unlocked and refuses when finalized', async () => {
    setActivePeriod();
    let deleted = 0;
    waspasModel.hapusHasil = async () => { deleted++; };
    locked = false;
    const success = response();
    await controller.hapusHasil({ session: { user: { id_user: 1 } } }, success);
    assert.equal(deleted, 1);
    assert.match(success.redirectedTo, /success=/);

    locked = true;
    const rejected = response();
    await controller.hapusHasil({ session: { user: { id_user: 1 } } }, rejected);
    locked = false;
    assert.match(decodeURIComponent(rejected.redirectedTo), /sudah difinalisasi/);
});

test('WASPAS finalization reports model failures and records successful finalization', async () => {
    setActivePeriod();
    waspasModel.finalisasi = async () => ({ ok: false, alasan: 'HASIL_USANG' });
    const rejected = response();
    await controller.finalisasi({ session: { user: { id_user: 1 } } }, rejected);
    assert.match(decodeURIComponent(rejected.redirectedTo), /data siswa terbaru/);

    waspasModel.finalisasi = async () => ({ ok: true, jumlah: 2 });
    let log = null;
    userModel.logActivity = async (...args) => { log = args; };
    const success = response();
    await controller.finalisasi({ session: { user: { id_user: 1 } } }, success);
    assert.equal(log[0], 1);
    assert.match(success.redirectedTo, /success=/);
});
