const test = require('node:test');
const assert = require('node:assert/strict');

const akunPath = require.resolve('../models/akunSiswaModel');
const akunSiswaModel = { findDetailByIdSiswa: async () => null };
require.cache[akunPath] = { id: akunPath, filename: akunPath, loaded: true, exports: akunSiswaModel };
const { isSiswa, kunciJikaSudahMengisi, wajibGantiPasswordSiswa } = require('../middlewares/siswaMiddleware');

function response() {
    return {
        statusCode: 200,
        redirectedTo: null,
        body: null,
        locals: {},
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        send(body) { this.body = body; return this; }
    };
}

test('student middleware redirects without a student session', async () => {
    const res = response();
    await isSiswa({ session: {} }, res, () => assert.fail('next must not run'));
    assert.equal(res.redirectedTo, '/login');
});

test('student middleware removes missing account session and redirects', async () => {
    akunSiswaModel.findDetailByIdSiswa = async () => null;
    const req = { session: { siswa: { id_siswa: 3 }, destroy: callback => callback() } };
    const res = response();
    await isSiswa(req, res, () => assert.fail('next must not run'));
    assert.equal(res.redirectedTo, '/login');
});

test('student middleware loads account and removes password from response locals', async () => {
    akunSiswaModel.findDetailByIdSiswa = async () => ({ id_siswa: 3, nama: 'Sari', password: 'hash' });
    const req = { session: { siswa: { id_siswa: 3 } } };
    const res = response();
    let continued = false;
    await isSiswa(req, res, () => { continued = true; });

    assert.equal(continued, true);
    assert.equal(req.akunSiswa.password, 'hash');
    assert.equal(res.locals.siswa.password, undefined);
    assert.equal(res.locals.siswa.nama, 'Sari');
});

test('student middleware reports lookup errors as HTTP 500', async () => {
    akunSiswaModel.findDetailByIdSiswa = async () => { throw new Error('db error'); };
    const res = response();
    const oldError = console.error;
    console.error = () => {};
    try {
        await isSiswa({ session: { siswa: { id_siswa: 3 } } }, res, () => {});
    } finally {
        console.error = oldError;
    }
    assert.equal(res.statusCode, 500);
});

test('inactive student is restricted except on the permitted stage route', () => {
    const req = { akunSiswa: { status_akun: 'nonaktif' }, baseUrl: '/siswa', path: '/form' };
    const res = response();
    kunciJikaSudahMengisi(req, res, () => assert.fail('next must not run'));
    assert.equal(res.redirectedTo, '/siswa/tahap-3');

    let continued = false;
    kunciJikaSudahMengisi({ ...req, path: '/tahap-3' }, response(), () => { continued = true; });
    assert.equal(continued, true);
});

test('student password change guard redirects until required password is changed', () => {
    const req = { akunSiswa: { status_akun: 'aktif', wajib_ganti_password: true }, baseUrl: '/siswa', path: '/form' };
    const res = response();
    wajibGantiPasswordSiswa(req, res, () => assert.fail('next must not run'));
    assert.equal(res.redirectedTo, '/siswa/ganti-password');

    let continued = false;
    wajibGantiPasswordSiswa({ ...req, path: '/ganti-password' }, response(), () => { continued = true; });
    assert.equal(continued, true);
});
