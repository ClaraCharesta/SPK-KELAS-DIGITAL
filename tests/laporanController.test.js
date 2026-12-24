const test = require('node:test');
const assert = require('node:assert/strict');

const waspasPath = require.resolve('../models/waspasModel');
const periodePath = require.resolve('../models/periodeModel');
const userPath = require.resolve('../models/userModel');
const pdfPath = require.resolve('../utils/pdfGenerator');
const waspasModel = {};
const periodeModel = {};
const userModel = {};
const pdfState = { calls: [] };
require.cache[waspasPath] = { id: waspasPath, filename: waspasPath, loaded: true, exports: waspasModel };
require.cache[periodePath] = { id: periodePath, filename: periodePath, loaded: true, exports: periodeModel };
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: userModel };
require.cache[pdfPath] = { id: pdfPath, filename: pdfPath, loaded: true, exports: { generateLaporanPDF: (...args) => pdfState.calls.push(args) } };
const controller = require('../controllers/laporanController');

function response() {
    return {
        statusCode: 200, view: null, data: null, sent: null, redirectedTo: null,
        status(code) { this.statusCode = code; return this; },
        render(view, data) { this.view = view; this.data = data; return this; },
        send(body) { this.sent = body; return this; },
        redirect(path) { this.redirectedTo = path; return this; }
    };
}
function request(role = 'operator') { return { session: { user: { id_user: 1, role } } }; }
function setup() {
    periodeModel.getActivePeriode = async () => ({ id_periode: 8, nama: 'Seleksi' });
    waspasModel.getHasilRanking = async () => [{ id_siswa: 2, ranking: 1 }];
    waspasModel.getBobotForLaporan = async () => [{ id_kriteria: 1, nilai_bobot: 1 }];
    waspasModel.getSiswaWithNilai = async () => [{ id_siswa: 2, nama: 'Ani', nilai: { 1: 90 } }];
    waspasModel.getKriteria = async () => [{ id_kriteria: 1, nama_kriteria: 'Nilai', jenis: 'benefit' }];
    waspasModel.getBobot = async () => [{ id_kriteria: 1, nilai_bobot: 1 }];
    userModel.getKepsekAktif = async () => ({ nama: 'Kepala Sekolah' });
    pdfState.calls.length = 0;
}

test('report index shows empty state when no active period exists', async () => {
    setup(); periodeModel.getActivePeriode = async () => null;
    const res = response();
    await controller.index(request('kepsek'), res);
    assert.equal(res.view, 'kepsek/laporan');
    assert.deepEqual(res.data.hasilRanking, []);
    assert.match(res.data.error, /Belum ada periode/);
});

test('report index renders ranking and attaches calculated WSM/WPM details', async () => {
    setup(); const res = response();
    await controller.index(request(), res);
    assert.equal(res.view, 'operator/laporan');
    assert.equal(res.data.hasilRanking[0].id_siswa, 2);
    assert.equal(typeof res.data.hasilRanking[0].wsm, 'number');
    assert.equal(typeof res.data.hasilRanking[0].wpm, 'number');
    assert.equal(res.data.error, null);
});

test('report index returns a server error when required ranking query fails', async () => {
    setup(); waspasModel.getHasilRanking = async () => { throw new Error('query failed'); };
    const res = response();
    const original = console.error; console.error = () => {};
    try { await controller.index(request(), res); } finally { console.error = original; }
    assert.equal(res.statusCode, 500);
    assert.match(res.sent, /kesalahan mengambil data laporan/);
});

test('PDF download redirects for missing period and empty ranking', async () => {
    setup(); periodeModel.getActivePeriode = async () => null;
    const noPeriod = response(); await controller.unduhPDF(request('kepsek'), noPeriod);
    assert.match(noPeriod.redirectedTo, /^\/kepsek\/dashboard\?/);

    setup(); waspasModel.getHasilRanking = async () => [];
    const empty = response(); await controller.unduhPDF(request(), empty);
    assert.match(decodeURIComponent(empty.redirectedTo), /Belum ada hasil perankingan/);
    assert.equal(pdfState.calls.length, 0);
});

test('PDF download enriches ranking and passes active principal data to generator', async () => {
    setup(); const res = response();
    await controller.unduhPDF(request('kepsek'), res);
    assert.equal(pdfState.calls.length, 1);
    assert.equal(pdfState.calls[0][0], res);
    assert.equal(pdfState.calls[0][1].kepsek.nama, 'Kepala Sekolah');
    assert.equal(typeof pdfState.calls[0][1].hasilRanking[0].wsm, 'number');
});

test('PDF download handles principal lookup failure and redirects on required query error', async () => {
    setup(); userModel.getKepsekAktif = async () => { throw new Error('offline'); };
    const original = console.error; console.error = () => {};
    try {
        await controller.unduhPDF(request(), response());
        assert.equal(pdfState.calls[0][1].kepsek, null);
        waspasModel.getHasilRanking = async () => { throw new Error('query failed'); };
        const failed = response(); await controller.unduhPDF(request(), failed);
        assert.match(decodeURIComponent(failed.redirectedTo), /kesalahan membuat laporan PDF/);
    } finally { console.error = original; }
});
