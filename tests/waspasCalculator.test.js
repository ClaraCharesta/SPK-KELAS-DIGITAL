const test = require('node:test');
const assert = require('node:assert/strict');
const { hitungWASPAS, tandaiSeriKuota } = require('../utils/waspasCalculator');

const kriteriaBenefit = [{ id_kriteria: 1, nama_kriteria: 'Nilai', jenis: 'benefit' }];
const bobotSatu = [{ id_kriteria: 1, nilai_bobot: 1 }];

test('WASPAS ranks the higher benefit value first', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 2, nama: 'Budi', nilai: { 1: 5 } },
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 10 } }
    ], kriteriaBenefit, bobotSatu);

    assert.deepEqual(hasil.hasil.map(item => item.id_siswa), [1, 2]);
    assert.deepEqual(hasil.hasil.map(item => item.ranking), [1, 2]);
    assert.equal(hasil.hasil[0].q, 1);
});

test('WASPAS uses lambda 0.5 by default and combines WSM and WPM equally', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 5, 2: 10 } }
    ], [
        { id_kriteria: 1, nama_kriteria: 'A', jenis: 'benefit' },
        { id_kriteria: 2, nama_kriteria: 'B', jenis: 'benefit' }
    ], [
        { id_kriteria: 1, nilai_bobot: 0.25 },
        { id_kriteria: 2, nilai_bobot: 0.75 }
    ]);

    assert.equal(hasil.lambda, 0.5);
    assert.equal(hasil.hasil[0].wsm, 1);
    assert.equal(hasil.hasil[0].wpm, 1);
    assert.equal(hasil.hasil[0].q, 1);
});

test('WASPAS accepts an explicit lambda override', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 5 } }
    ], kriteriaBenefit, bobotSatu, 0.25);

    assert.equal(hasil.lambda, 0.25);
});

test('WASPAS normalizes cost criteria so the lower value ranks first', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 4 } },
        { id_siswa: 2, nama: 'Budi', nilai: { 1: 2 } }
    ], [{ id_kriteria: 1, nama_kriteria: 'Biaya', jenis: 'cost' }], bobotSatu);

    assert.deepEqual(hasil.hasil.map(item => item.id_siswa), [2, 1]);
    assert.equal(hasil.minNilai[1], 2);
});

test('equal scores are resolved by student ID and reported as a full tie', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 9, nama: 'Budi', nilai: { 1: 7 } },
        { id_siswa: 3, nama: 'Ani', nilai: { 1: 7 } }
    ], kriteriaBenefit, bobotSatu);

    assert.deepEqual(hasil.hasil.map(item => item.id_siswa), [3, 9]);
    assert.equal(hasil.seri.jumlahKelompok, 1);
    assert.equal(hasil.seri.jumlahSiswa, 2);
    assert.equal(hasil.seri.jumlahSeriPenuh, 1);
});

test('missing values use the midpoint of the observed criterion range', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 2 } },
        { id_siswa: 2, nama: 'Budi', nilai: { 1: null } },
        { id_siswa: 3, nama: 'Cici', nilai: { 1: 10 } }
    ], kriteriaBenefit, bobotSatu);

    assert.equal(hasil.matrixKeputusan.find(item => item.id_siswa === 2).nilai[1], 6);
});

test('quota marker identifies a tie group that crosses the quota boundary', () => {
    const hasil = hitungWASPAS([
        { id_siswa: 1, nama: 'Ani', nilai: { 1: 10 } },
        { id_siswa: 2, nama: 'Budi', nilai: { 1: 8 } },
        { id_siswa: 3, nama: 'Cici', nilai: { 1: 8 } }
    ], kriteriaBenefit, bobotSatu);
    const seri = tandaiSeriKuota(hasil.seri, 2);

    assert.equal(seri.jumlahDiBatasKuota, 1);
    assert.equal(seri.kelompok[0].diBatasKuota, true);
});

test('empty input returns an empty ranking and no ties', () => {
    const hasil = hitungWASPAS([], kriteriaBenefit, bobotSatu);

    assert.deepEqual(hasil.hasil, []);
    assert.equal(hasil.seri.jumlahKelompok, 0);
});
