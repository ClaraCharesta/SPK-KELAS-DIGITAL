const test = require('node:test');
const assert = require('node:assert/strict');

function stub(relative, value) {
    const path = require.resolve(relative);
    require.cache[path] = { id: path, filename: path, loaded: true, exports: value };
}
function res() {
    return { statusCode: 200, view: null, data: null, sent: null, redirectedTo: null,
        render(v, d) { this.view = v; this.data = d; return this; },
        status(c) { this.statusCode = c; return this; },
        send(b) { this.sent = b; return this; },
        redirect(p) { this.redirectedTo = p; return this; },
        json(d) { this.data = d; return this; } };
}
const periode = {};
const waspas = {};
const log = {};
const kriteria = {};
const user = {};
const akun = {};
const akunService = {};
const dashboardModel = {};
let activePeriodRow = null;
stub('../models/periodeModel', periode);
stub('../models/waspasModel', waspas);
stub('../models/logModel', log);
stub('../models/kriteriaModel', kriteria);
stub('../models/userModel', user);
stub('../models/dashboardModel', dashboardModel);
stub('../models/akunSiswaModel', akun);
stub('../models/siswaModel', {});
stub('../utils/akunSiswaService', akunService);
stub('../config/database', { query: async () => [[activePeriodRow]] });
stub('../utils/lockHelper', { cekTerkunci: async () => false });
stub('../utils/bobotHelper', { cekBobotFinal: async () => false });
const ranking = require('../controllers/rankingController');
const riwayat = require('../controllers/riwayatController');
const logController = require('../controllers/logController');
const kriteriaController = require('../controllers/kriteriaController');
const dashboard = require('../controllers/dashboardController');
const akunController = require('../controllers/akunSiswaController');

test('ranking page handles missing period and detail endpoint returns model data', async () => {
    periode.getActivePeriode = async () => null;
    const empty = res(); await ranking.index({ session: { user: {} } }, empty);
    assert.equal(empty.data.hasilRanking.length, 0);
    waspas.getDetailNilaiSiswa = async id => ({ id_siswa: Number(id), nilai: 88 });
    const detail = res(); await ranking.detailSiswaJSON({ params: { id_siswa: '5' } }, detail);
    assert.deepEqual(detail.data, { success: true, detail: { id_siswa: 5, nilai: 88 } });
});

test('ranking page attaches WSM/WPM fields for an active period and returns HTTP 500 on query error', async () => {
    periode.getActivePeriode = async () => ({ id_periode: 4 });
    waspas.getHasilRanking = async () => [{ id_siswa: 1, ranking: 1 }];
    waspas.getSiswaWithNilai = async () => [{ id_siswa: 1, nilai: { 1: 90 } }];
    waspas.getKriteria = async () => [{ id_kriteria: 1, jenis: 'benefit' }];
    waspas.getBobot = async () => [{ id_kriteria: 1, nilai_bobot: 1 }];
    const ok = res(); await ranking.index({ session: { user: {} } }, ok);
    assert.equal(typeof ok.data.hasilRanking[0].wsm, 'number');
    waspas.getHasilRanking = async () => { throw Error('db'); };
    const original = console.error; console.error = () => {};
    try { const failed = res(); await ranking.index({ session: { user: {} } }, failed); assert.equal(failed.statusCode, 500); }
    finally { console.error = original; }
});

test('history page filters completed closed periods, renders selected detail, and returns 404 for invalid period', async () => {
    periode.getAll = async () => [
        { id_periode: 2, status_periode: 'ditutup', status_penyelesaian: 'selesai' },
        { id_periode: 3, status_periode: 'aktif', status_penyelesaian: 'berjalan' }
    ];
    const index = res(); await riwayat.index({ session: { user: {} } }, index);
    assert.equal(index.data.periodeTertutup.length, 1);
    waspas.getHasilRanking = async () => [{ ranking: 1 }];
    waspas.getBobotForLaporan = async () => [{ nilai_bobot: 1 }];
    const detail = res(); await riwayat.detail({ params: { id_periode: '2' }, session: { user: {} } }, detail);
    assert.equal(detail.data.selectedPeriode.id_periode, 2);
    const missing = res(); await riwayat.detail({ params: { id_periode: '99' }, session: { user: {} } }, missing);
    assert.equal(missing.statusCode, 404);
});

test('activity log passes optional filters and handles model error', async () => {
    let args; log.getAllLogs = async (...values) => { args = values; return [{ id: 1 }]; };
    const page = res(); await logController.index({ query: { role: 'operator', tanggal: '2026-12-21' }, session: { user: {} } }, page);
    assert.deepEqual(args, ['operator', '2026-12-21']);
    assert.equal(page.data.logs.length, 1);
    log.getAllLogs = async () => { throw Error('db'); };
    const original = console.error; console.error = () => {};
    try { const failed = res(); await logController.index({ query: {}, session: { user: {} } }, failed); assert.equal(failed.statusCode, 500); }
    finally { console.error = original; }
});

test('criteria create validates names and stores allowed criterion in active period', async () => {
    const future = new Date(); future.setDate(future.getDate() - 2);
    periode.getActivePeriode = async () => ({ id_periode: 8, tanggal_mulai: future.toISOString().slice(0, 10) });
    kriteria.checkPerankinganDimulai = async () => false;
    kriteria.checkBobotSudahFinal = async () => false;
    kriteria.checkNamaExists = async () => false;
    let saved; kriteria.create = async value => { saved = value; };
    user.logActivity = async () => {};
    const invalid = res(); await kriteriaController.create({ body: { nama_kriteria: 'Nilai 1', jenis: 'benefit' }, session: { user: { id_user: 1 } } }, invalid);
    assert.match(decodeURIComponent(invalid.redirectedTo), /hanya boleh/);
    const valid = res(); await kriteriaController.create({ body: { nama_kriteria: 'Nilai Akademik', jenis: 'benefit', keterangan: 'Nilai' }, session: { user: { id_user: 1 } } }, valid);
    assert.equal(saved.nama_kriteria, 'Nilai Akademik');
    assert.equal(saved.id_periode, 8);
});

test('criteria index renders active-period criteria and delete respects usage lock', async () => {
    const past = new Date(); past.setDate(past.getDate() - 2);
    periode.getActivePeriode = async () => ({ id_periode: 8, tanggal_mulai: past.toISOString().slice(0, 10) });
    kriteria.getAll = async () => [{ id_kriteria: 1 }];
    kriteria.checkPerankinganDimulai = async () => false;
    kriteria.checkBobotSudahFinal = async () => false;
    const page = res(); await kriteriaController.index({ session: { user: {} }, query: {} }, page);
    assert.equal(page.data.kriteriaList.length, 1);
    kriteria.getById = async () => ({ id_periode: 8, nama_kriteria: 'Nilai' });
    kriteria.checkSedangDipakai = async () => true;
    const blocked = res(); await kriteriaController.delete({ params: { id_kriteria: 1 }, session: { user: { id_user: 1 } } }, blocked);
    assert.match(decodeURIComponent(blocked.redirectedTo), /tidak dapat dihapus/);
});

test('dashboard renders admin and operator empty-period summaries', async () => {
    dashboardModel.getAdminStats = async () => ({ total: 3 });
    const admin = res(); await dashboard.showAdminDashboard({ session: { user: {} } }, admin);
    assert.equal(admin.view, 'admin/dashboard');
    assert.equal(admin.data.stats.total, 3);
    activePeriodRow = null;
    periode.getLatestPeriode = async () => null;
    dashboardModel.getChartData = async () => ({ labels: [], data: [] });
    dashboardModel.getRiwayatAntarPeriode = async () => [];
    const operator = res(); await dashboard.showOperatorDashboard({ session: { user: {} } }, operator);
    assert.equal(operator.view, 'operator/dashboard');
    assert.equal(operator.data.stats.totalSiswa, 0);
});

test('student account generation redirects when no active period and renders generated reset card', async () => {
    const sessionUser = { id_user: 9, nama: 'Operator' };
    periode.getActivePeriode = async () => null;
    const noPeriodReq = { session: { user: sessionUser } };
    const noPeriod = res(); await akunController.generate(noPeriodReq, noPeriod);
    assert.equal(noPeriod.redirectedTo, '/operator/siswa');
    assert.match(noPeriodReq.session.akunSiswaFlash.pesan, /Belum ada periode/);

    periode.getActivePeriode = async () => ({ id_periode: 8, tanggal_mulai: '2020-01-01' });
    akunService.resetPasswordSiswa = async () => ({ ok: true });
    akun.getDataKartu = async id => ({ id_siswa: id, nama: 'Ani' });
    const reset = res();
    await akunController.resetPassword({
        params: { id_siswa: '17' }, protocol: 'https', get: () => 'example.test',
        session: { user: sessionUser }
    }, reset);
    assert.equal(reset.view, 'operator/kartu-akun');
    assert.equal(reset.data.urlLogin, 'https://example.test/login');
});

test('student account card actions reject finalized results', async () => {
    periode.getActivePeriode = async () => ({ id_periode: 8 });
    waspas.isFinal = async () => true;
    const request = { session: { user: { id_user: 9, nama: 'Operator' } } };
    const all = res(); await akunController.kartuSemua(request, all);
    assert.equal(all.redirectedTo, '/operator/siswa');
    assert.match(request.session.akunSiswaFlash.pesan, /difinalisasi/);
});
