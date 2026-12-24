const test = require('node:test');
const assert = require('node:assert/strict');

const dbPath = require.resolve('../config/database');
const db = { query: async () => [[{ jumlah: 0, dfc: null }]] };
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: db };
const { cekBobotFinal, DFC_THRESHOLD } = require('../utils/bobotHelper');

test('weight helper uses the configured DFC threshold', () => {
    assert.equal(DFC_THRESHOLD, 0.1);
});

test('weight helper returns false when no stored weights exist', async () => {
    db.query = async () => [[{ jumlah: 0, dfc: null }]];
    assert.equal(await cekBobotFinal(2), false);
});

test('weight helper returns false when DFC is missing', async () => {
    db.query = async () => [[{ jumlah: 2, dfc: null }]];
    assert.equal(await cekBobotFinal(2), false);
});

test('weight helper considers DFC below threshold final and boundary not final', async () => {
    db.query = async () => [[{ jumlah: 3, dfc: 0.0999 }]];
    assert.equal(await cekBobotFinal(2), true);
    db.query = async () => [[{ jumlah: 3, dfc: 0.1 }]];
    assert.equal(await cekBobotFinal(2), false);
});
