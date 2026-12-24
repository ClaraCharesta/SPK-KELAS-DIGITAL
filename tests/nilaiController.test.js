const test = require('node:test');
const assert = require('node:assert/strict');

const dbPath = require.resolve('../config/database');
const nilaiPath = require.resolve('../models/nilaiModel');
const periodePath = require.resolve('../models/periodeModel');
const userPath = require.resolve('../models/userModel');
const kriteriaPath = require.resolve('../models/kriteriaModel');
const akunPath = require.resolve('../models/akunSiswaModel');
const waspasPath = require.resolve('../models/waspasModel');
const templatePath = require.resolve('../utils/templateGenerator');
const lockPath = require.resolve('../utils/lockHelper');
const bobotPath = require.resolve('../utils/bobotHelper');

const db = {};
const nilaiModel = { upsertNilai: async () => {} };
const periodeModel = {};
const userModel = { logActivity: async () => {} };
const kriteriaModel = {};
const akunSiswaModel = { ringkasan: async () => ({ belumKonfirmasi: 0 }) };
const waspasModel = { invalidateHasilJikaAda: async () => {} };
let locked = false;
let bobotFinal = true;
for (const [path, value] of [
    [dbPath, db], [nilaiPath, nilaiModel], [periodePath, periodeModel], [userPath, userModel],
    [kriteriaPath, kriteriaModel], [akunPath, akunSiswaModel], [waspasPath, waspasModel],
    [templatePath, { generateTemplateNilai: async () => {}, isKriteriaIsianSiswa: () => false, adaNilai: value => value !== null && value !== undefined }],
    [lockPath, { cekTerkunci: async () => locked }], [bobotPath, { cekBobotFinal: async () => bobotFinal }]
]) {
    require.cache[path] = { id: path, filename: path, loaded: true, exports: value };
}
const controller = require('../controllers/nilaiController');

function response() {
    return { redirectedTo: null, redirect(path) { this.redirectedTo = path; return this; } };
}

function req(body = {}) {
    return { params: { id_siswa: '7' }, body, session: { user: { id_user: 1 } } };
}

function setupConnection() {
    const calls = [];
    const conn = {
        calls,
        async beginTransaction() { calls.push('begin'); },
        async query(sql) {
            calls.push(sql);
            if (sql.includes('SELECT status_penyelesaian')) return [[{ status_penyelesaian: 'berjalan' }]];
            if (sql.includes('SELECT s.id_siswa')) return [[{ id_siswa: 7, nama: 'Ayu', status_minat: 'berminat' }]];
            if (sql.includes('SELECT id_kriteria, nama_kriteria FROM kriteria')) return [[{ id_kriteria: 1, nama_kriteria: 'Minat Belajar' }]];
            if (sql.includes('SELECT id_kriteria, nilai_mentah FROM nilai_siswa')) return [[]];
            return [{ affectedRows: 1 }];
        },
        async commit() { calls.push('commit'); },
        async rollback() { calls.push('rollback'); },
        release() { calls.push('release'); }
    };
    db.query = async () => [[{ jumlah: 1 }]];
    db.getConnection = async () => conn;
    periodeModel.getActivePeriode = async () => ({ id_periode: 4, tanggal_mulai: '2020-01-01' });
    akunSiswaModel.ringkasan = async () => ({ belumKonfirmasi: 0 });
    locked = false;
    bobotFinal = true;
    return conn;
}

test('value entry rejects incomplete and duplicate criterion payloads before transaction', async () => {
    setupConnection();
    const incomplete = response();
    await controller.saveNilai(req({ id_kriteria: [], nilai_mentah: [] }), incomplete);
    assert.match(decodeURIComponent(incomplete.redirectedTo), /Data nilai tidak lengkap/);

    const duplicate = response();
    await controller.saveNilai(req({ id_kriteria: ['1', '1'], nilai_mentah: ['2', '3'] }), duplicate);
    assert.match(decodeURIComponent(duplicate.redirectedTo), /kriteria duplikat/);
});

test('value entry transaction validates ranges and saves valid scores', async () => {
    const conn = setupConnection();
    let upsert = null;
    nilaiModel.upsertNilai = async (...args) => { upsert = args; };
    const invalid = response();
    await controller.saveNilai(req({ id_kriteria: ['1'], nilai_mentah: ['0'] }), invalid);
    assert.match(decodeURIComponent(invalid.redirectedTo), /tidak boleh 0/);
    assert.ok(conn.calls.includes('rollback'));

    const goodConn = setupConnection();
    const valid = response();
    await controller.saveNilai(req({ id_kriteria: ['1'], nilai_mentah: ['4'] }), valid);
    assert.deepEqual(upsert, ['7', 1, 4, goodConn]);
    assert.ok(goodConn.calls.includes('commit'));
    assert.ok(goodConn.calls.includes('release'));
    assert.match(valid.redirectedTo, /success=/);
});

test('value entry blocks changes when no active period or no students exist', async () => {
    setupConnection();
    periodeModel.getActivePeriode = async () => null;
    const noPeriod = response();
    await controller.saveNilai(req({ id_kriteria: ['1'], nilai_mentah: ['3'] }), noPeriod);
    assert.match(decodeURIComponent(noPeriod.redirectedTo), /Belum ada periode/);

    periodeModel.getActivePeriode = async () => ({ id_periode: 4, tanggal_mulai: '2020-01-01' });
    db.query = async () => [[{ jumlah: 0 }]];
    const noStudents = response();
    await controller.saveNilai(req({ id_kriteria: ['1'], nilai_mentah: ['3'] }), noStudents);
    assert.match(decodeURIComponent(noStudents.redirectedTo), /belum ada data siswa/);
});
