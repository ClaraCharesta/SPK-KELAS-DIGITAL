const test = require('node:test');
const assert = require('node:assert/strict');

const periodePath = require.resolve('../models/periodeModel');
const waspasPath = require.resolve('../models/waspasModel');
const periodeModel = { getActivePeriode: async () => null };
const waspasModel = { checkAdaSiswaLulus: async () => false };
require.cache[periodePath] = { id: periodePath, filename: periodePath, loaded: true, exports: periodeModel };
require.cache[waspasPath] = { id: waspasPath, filename: waspasPath, loaded: true, exports: waspasModel };
const cekLock = require('../middlewares/lockMiddleware');

function response() {
    return {
        statusCode: 200,
        redirectedTo: null,
        body: null,
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        send(body) { this.body = body; return this; }
    };
}

test('lock middleware continues when no active period exists', async () => {
    periodeModel.getActivePeriode = async () => null;
    let continued = false;
    await cekLock({ originalUrl: '/operator/siswa' }, response(), () => { continued = true; });
    assert.equal(continued, true);
});

test('lock middleware records active period when not locked', async () => {
    const periode = { id_periode: 12 };
    periodeModel.getActivePeriode = async () => periode;
    waspasModel.checkAdaSiswaLulus = async () => false;
    const req = { originalUrl: '/operator/siswa' };
    let continued = false;

    await cekLock(req, response(), () => { continued = true; });

    assert.equal(continued, true);
    assert.equal(req.periodeAktif, periode);
});

test('lock middleware redirects a locked period to the route base with an error', async () => {
    periodeModel.getActivePeriode = async () => ({ id_periode: 12 });
    waspasModel.checkAdaSiswaLulus = async () => true;
    const res = response();

    await cekLock({ originalUrl: '/operator/siswa/create' }, res, () => assert.fail('next must not run'));

    assert.match(res.redirectedTo, /^\/operator\/siswa\?error=/);
});

test('lock middleware returns server error when model lookup fails', async () => {
    periodeModel.getActivePeriode = async () => { throw new Error('database unavailable'); };
    const res = response();
    const oldError = console.error;
    console.error = () => {};
    try {
        await cekLock({ originalUrl: '/operator/siswa' }, res, () => assert.fail('next must not run'));
    } finally {
        console.error = oldError;
    }
    assert.equal(res.statusCode, 500);
});
