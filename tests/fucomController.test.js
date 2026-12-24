const test = require('node:test');
const assert = require('node:assert/strict');

const fucomPath = require.resolve('../models/fucomModel');
const periodePath = require.resolve('../models/periodeModel');
const userPath = require.resolve('../models/userModel');
const lockPath = require.resolve('../utils/lockHelper');
const { dataPhiLama, labelPhiTerdekat, nilaiPhiTerdekat } = require('../utils/fucomPhi');
const fucomModel = {};
const periodeModel = {};
const userModel = {};
let locked = false;
require.cache[fucomPath] = { id: fucomPath, filename: fucomPath, loaded: true, exports: fucomModel };
require.cache[periodePath] = { id: periodePath, filename: periodePath, loaded: true, exports: periodeModel };
require.cache[userPath] = { id: userPath, filename: userPath, loaded: true, exports: userModel };
require.cache[lockPath] = { id: lockPath, filename: lockPath, loaded: true, exports: { cekTerkunci: async () => locked } };
const controller = require('../controllers/fucomController');

function response() {
    return {
        redirectedTo: null,
        rendered: null,
        renderData: null,
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        send() { return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        render(view, data) { this.rendered = view; this.renderData = data; return this; }
    };
}

function req(body = {}) {
    return { body, query: {}, session: { user: { id_user: 1, nama: 'Operator' } } };
}

function criteria() {
    return [
        { id_kriteria: 1, nama_kriteria: 'A' },
        { id_kriteria: 2, nama_kriteria: 'B' },
        { id_kriteria: 3, nama_kriteria: 'C' }
    ];
}

function comparisons(values = ['2', '2']) {
    return [
        { id_kriteria_asal: 1, id_kriteria_pembanding: 2, peringkat_asal: 1, nilai_perbandingan: values[0], nama_kriteria_asal: 'A', nama_kriteria_pembanding: 'B' },
        { id_kriteria_asal: 2, id_kriteria_pembanding: 3, peringkat_asal: 2, nilai_perbandingan: values[1], nama_kriteria_asal: 'B', nama_kriteria_pembanding: 'C' }
    ];
}

function setPeriod() {
    periodeModel.getActivePeriode = async () => ({ id_periode: 8, tanggal_mulai: '2020-01-01' });
    fucomModel.getKriteria = async () => criteria();
    userModel.getById = async () => ({ nama: 'Operator' });
    userModel.logActivity = async () => {};
    locked = false;
}

test('FUCOM index renders active period and respondent data', async () => {
    setPeriod();
    fucomModel.getRespondenList = async () => ['Operator'];
    fucomModel.getPerbandinganByResponden = async () => comparisons();
    fucomModel.getBobotFinal = async () => [];
    const res = response();

    await controller.index(req(), res);

    assert.equal(res.rendered, 'operator/fucom');
    assert.equal(res.renderData.kriteriaList.length, 3);
    assert.equal(res.renderData.dfcKonsisten, false);
});

test('legacy phi is shown and restored as the closest verbal choice', () => {
    const rows = comparisons(['1.30', '1.30']);
    assert.equal(dataPhiLama(rows), true);
    assert.equal(labelPhiTerdekat(1.3), 'Sedikit lebih penting');
    assert.equal(nilaiPhiTerdekat(1.3), '1.25');
});

test('FUCOM save rejects duplicate criteria order before storing data', async () => {
    setPeriod();
    const res = response();
    await controller.saveInput(req({
        id_kriteria_urutan: ['1', '1', '3'],
        nilai_perbandingan_0: '2', nilai_perbandingan_1: '2'
    }), res);

    assert.match(decodeURIComponent(res.redirectedTo), /hanya boleh dipilih satu kali/);
});

test('FUCOM save validates input and stores ordered comparisons with the threshold', async () => {
    setPeriod();
    let args = null;
    fucomModel.simpanResponden = async (...values) => { args = values; return { ok: true }; };
    const res = response();
    await controller.saveInput(req({
        id_kriteria_urutan: ['1', '2', '3'],
        nilai_phi: ['1.25', '1.50']
    }), res);

    assert.equal(args[0], 8);
    assert.equal(args[1], 'Operator');
    assert.deepEqual(args[2].map(pair => pair.peringkat_asal), [1, 2]);
    assert.equal(args[2][0].nilai_perbandingan, '1.25');
    assert.equal(args[2][1].nilai_perbandingan, '1.50');
    assert.equal(args[3], 0.025);
    assert.match(res.redirectedTo, /success=/);
});

test('FUCOM edit rejects when no saved respondent exists', async () => {
    setPeriod();
    fucomModel.getRespondenList = async () => [];
    const res = response();
    await controller.editInput(req(), res);
    assert.match(decodeURIComponent(res.redirectedTo), /tidak ditemukan/);
});

test('FUCOM delete removes respondent data when the period is unlocked', async () => {
    setPeriod();
    fucomModel.getRespondenList = async () => ['Operator'];
    let args = null;
    fucomModel.hapusResponden = async (...values) => { args = values; return { ok: true }; };
    const res = response();
    await controller.hapusResponden(req(), res);

    assert.deepEqual(args, [8, 0.025]);
    assert.match(res.redirectedTo, /success=/);
});

test('FUCOM calculation creates a preview and waits for explicit finalization', async () => {
    setPeriod();
    fucomModel.getRespondenList = async () => ['Operator'];
    fucomModel.getPerbandinganByResponden = async () => comparisons();
    fucomModel.getBobotFinal = async () => [];
    fucomModel.buatSidikJari = rows => rows.map(row => `${row.id_kriteria_asal}:${row.id_kriteria_pembanding}:${row.nilai_perbandingan}`).join('|');
    let saved = null;
    fucomModel.saveBobotFinal = async (...values) => { saved = values; return true; };
    const request = req();
    const res = response();
    await controller.hitungBobot(request, res);

    assert.equal(saved, null);
    assert.equal(request.session.previewFUCOM.id_periode, 8);
    assert.equal(request.session.previewFUCOM.bobot.length, 3);
    assert.ok(Math.abs(request.session.previewFUCOM.bobot.reduce((sum, item) => sum + item.bobot, 0) - 1) < 1e-12);
    assert.equal(request.session.previewFUCOM.dfc, 0);
    assert.equal(request.session.previewFUCOM.lolosDfc, true);
    assert.equal(request.session.previewFUCOM.lolosBatasBobot, true);
    assert.match(res.redirectedTo, /success=/);
});

test('FUCOM calculation rejects an extreme distribution below the 3 percent floor', async () => {
    setPeriod();
    fucomModel.getRespondenList = async () => ['Operator'];
    fucomModel.getPerbandinganByResponden = async () => comparisons(['9', '9']);
    fucomModel.getBobotFinal = async () => [];
    fucomModel.buatSidikJari = () => 'fingerprint';
    fucomModel.saveBobotFinal = async () => assert.fail('unbalanced weights must not be saved');
    const res = response();
    await controller.hitungBobot(req(), res);

    assert.match(decodeURIComponent(res.redirectedTo), /bobot di bawah 3%/);
    assert.equal(res.redirectedTo.includes('success='), false);
});

test('FUCOM finalization persists only a valid preview from the active period', async () => {
    setPeriod();
    let saved = null;
    fucomModel.saveBobotFinal = async (...values) => { saved = values; return true; };
    const request = req();
    request.session.previewFUCOM = {
        id_periode: 8,
        bobot: [{ id_kriteria: 1, nama_kriteria: 'A', bobot: 0.6 }, { id_kriteria: 2, nama_kriteria: 'B', bobot: 0.4 }],
        dfc: 0,
        sidikJari: 'fingerprint',
        namaResponden: 'Operator',
        lolosDfc: true,
        lolosBatasBobot: true,
        bobotDiBawahBatas: []
    };
    const res = response();

    await controller.finalisasiBobot(request, res);

    assert.equal(saved[0], 8);
    assert.equal(saved[3], 'fingerprint');
    assert.equal(request.session.previewFUCOM, undefined);
    assert.match(res.redirectedTo, /success=/);
});
