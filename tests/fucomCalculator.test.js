const test = require('node:test');
const assert = require('node:assert/strict');
const { hitungFUCOM, hitungDFC } = require('../utils/fucomCalculator');

const duaKriteria = [
    { id_kriteria: 1, nama: 'Kriteria A' },
    { id_kriteria: 2, nama: 'Kriteria B' }
];

test('FUCOM normalizes two criterion weights and returns expected order', () => {
    const hasil = hitungFUCOM(duaKriteria, [2]);

    assert.equal(hasil.bobot.length, 2);
    assert.deepEqual(hasil.bobot.map(item => item.id_kriteria), [1, 2]);
    assert.ok(Math.abs(hasil.bobot[0].bobot - 2 / 3) < 1e-12);
    assert.ok(Math.abs(hasil.bobot[1].bobot - 1 / 3) < 1e-12);
    assert.ok(Math.abs(hasil.bobot.reduce((sum, item) => sum + item.bobot, 0) - 1) < 1e-12);
});

test('FUCOM calculates three weights from sequential comparison ratios', () => {
    const kriteria = [
        ...duaKriteria,
        { id_kriteria: 3, nama: 'Kriteria C' }
    ];
    const hasil = hitungFUCOM(kriteria, [2, 3]);

    assert.deepEqual(hasil.bobot.map(item => Number(item.bobot.toFixed(6))), [0.6, 0.3, 0.1]);
    assert.equal(hasil.dfc, 0);
});

test('FUCOM DFC returns maximum adjacent and two-step ratio deviation', () => {
    const dfc = hitungDFC([0.5, 0.3, 0.2], [2, 1.5]);

    assert.ok(Math.abs(dfc - 0.5) < 1e-12);
});

test('FUCOM rejects fewer than two criteria', () => {
    assert.throws(() => hitungFUCOM([{ id_kriteria: 1, nama: 'A' }], []), /minimal 2 kriteria/);
});

test('FUCOM rejects comparison count that does not match criteria', () => {
    assert.throws(() => hitungFUCOM(duaKriteria, []), /Jumlah nilai perbandingan harus 1/);
    assert.throws(() => hitungFUCOM(duaKriteria, [2, 3]), /Jumlah nilai perbandingan harus 1/);
});

test('FUCOM rejects non-finite and non-positive comparison values', () => {
    for (const value of [0, -1, NaN, Infinity]) {
        assert.throws(() => hitungFUCOM(duaKriteria, [value]), /tidak valid/);
    }
});

test('FUCOM rejects comparison below one and includes pair in the message', () => {
    assert.throws(
        () => hitungFUCOM(duaKriteria, [0.9]),
        /Kriteria A dibanding Kriteria B.*kurang dari 1/
    );
});

test('FUCOM accepts comparison equal to one and returns named weights', () => {
    const hasil = hitungFUCOM(duaKriteria, [1]);

    assert.deepEqual(hasil.bobot.map(item => item.nama_kriteria), ['Kriteria A', 'Kriteria B']);
    assert.deepEqual(hasil.bobot.map(item => item.bobot), [0.5, 0.5]);
});
