const test = require('node:test');
const assert = require('node:assert/strict');
const { simpan, ambilSekali } = require('../utils/kartuAkunCache');

test('account card cache token is bound to its user and consumable once', () => {
    const payload = [{ id_siswa: 17, nama: 'Ayu' }];
    const token = simpan(4, payload);

    assert.match(token, /^[a-f0-9]{48}$/);
    assert.equal(ambilSekali(token, 5), null);
    assert.equal(ambilSekali(token, 4), null);
});

test('account card cache returns payload for matching user and then removes token', () => {
    const payload = [{ id_siswa: 18, nama: 'Bima' }];
    const token = simpan(9, payload);

    assert.deepEqual(ambilSekali(token, 9), payload);
    assert.equal(ambilSekali(token, 9), null);
});

test('account card cache returns null for an unknown token', () => {
    assert.equal(ambilSekali('missing-token', 1), null);
});
