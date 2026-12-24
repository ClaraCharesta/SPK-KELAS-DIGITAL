const test = require('node:test');
const assert = require('node:assert/strict');

const waspasPath = require.resolve('../models/waspasModel');
const waspasModel = { isFinal: async id => id === 4 };
require.cache[waspasPath] = { id: waspasPath, filename: waspasPath, loaded: true, exports: waspasModel };
const { cekTerkunci } = require('../utils/lockHelper');

test('lock helper delegates period final status to WASPAS model', async () => {
    assert.equal(await cekTerkunci(4), true);
    assert.equal(await cekTerkunci(5), false);
});
