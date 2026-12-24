const test = require('node:test');
const assert = require('node:assert/strict');
const { isPeriodeSudahMulai, pesanBelumMulai } = require('../utils/periodeHelper');

test('periode helper treats a missing period as not started', () => {
    assert.equal(isPeriodeSudahMulai(null), false);
});

test('periode helper treats a period without start date as already usable', () => {
    assert.equal(isPeriodeSudahMulai({}), true);
});

test('periode helper recognizes a past start date', () => {
    assert.equal(isPeriodeSudahMulai({ tanggal_mulai: '2020-01-01' }), true);
});

test('periode helper recognizes a future start date', () => {
    assert.equal(isPeriodeSudahMulai({ tanggal_mulai: '2999-01-01' }), false);
});

test('periode helper formats a not-yet-started period message in Indonesian', () => {
    const pesan = pesanBelumMulai({ tahun_ajaran: '2026/2027', tanggal_mulai: '2999-01-05' });

    assert.match(pesan, /2026\/2027/);
    assert.match(pesan, /5 Januari 2999/);
});
