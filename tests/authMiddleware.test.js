const test = require('node:test');
const assert = require('node:assert/strict');
const { isAuthenticated, checkRole, wajibGantiPasswordGuard } = require('../middlewares/authMiddleware');

function mockResponse() {
    return {
        statusCode: 200,
        redirectedTo: null,
        sent: null,
        locals: {},
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        send(value) { this.sent = value; return this; }
    };
}

test('authentication middleware redirects anonymous requests to login', () => {
    const res = mockResponse();
    let continued = false;

    isAuthenticated({ session: {} }, res, () => { continued = true; });

    assert.equal(continued, false);
    assert.equal(res.redirectedTo, '/login');
});

test('authentication middleware allows an authenticated request', () => {
    const res = mockResponse();
    let continued = false;

    isAuthenticated({ session: { user: { id_user: 1 } } }, res, () => { continued = true; });

    assert.equal(continued, true);
});

test('role middleware permits an allowed role and rejects a disallowed role', () => {
    const allowRes = mockResponse();
    let continued = false;
    checkRole('admin', 'operator')(
        { session: { user: { role: 'operator' } } },
        allowRes,
        () => { continued = true; }
    );
    assert.equal(continued, true);

    const rejectRes = mockResponse();
    checkRole('admin')({ session: { user: { role: 'kepsek' } } }, rejectRes, () => {});
    assert.equal(rejectRes.statusCode, 403);
    assert.match(rejectRes.sent, /tidak memiliki akses/);
});

test('password change guard allows only restricted routes until password changes', () => {
    const user = { role: 'operator', wajibGantiPassword: true };
    const allowedRes = mockResponse();
    let continued = false;
    wajibGantiPasswordGuard(
        { session: { user }, path: '/ganti-password-wajib' },
        allowedRes,
        () => { continued = true; }
    );
    assert.equal(continued, true);
    assert.equal(allowedRes.locals.wajibGantiPassword, true);

    const blockedRes = mockResponse();
    wajibGantiPasswordGuard(
        { session: { user }, path: '/operator/siswa' },
        blockedRes,
        () => {}
    );
    assert.equal(blockedRes.redirectedTo, '/dashboard');
});

test('password change guard allows ordinary routes after password change', () => {
    const res = mockResponse();
    let continued = false;
    wajibGantiPasswordGuard(
        { session: { user: { role: 'operator', wajibGantiPassword: false } }, path: '/operator/siswa' },
        res,
        () => { continued = true; }
    );

    assert.equal(continued, true);
    assert.equal(res.locals.wajibGantiPassword, false);
});
