process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'unit-test-session-secret-32-characters-minimum';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
    statusSesiSiswa,
    statusSesiStaf,
    pesanTimeout,
    siswaIdleTimeout,
    userIdleTimeout,
    pingSesi
} = require('../middlewares/sessionTimeout');
const cfg = require('../config/sessionConfig');

function mockResponse() {
    return {
        headers: {},
        statusCode: 200,
        redirectedTo: null,
        body: null,
        locals: {},
        set(value) { Object.assign(this.headers, value); return this; },
        clearCookie(name) { this.clearedCookie = name; return this; },
        status(code) { this.statusCode = code; return this; },
        redirect(path) { this.redirectedTo = path; return this; },
        json(body) { this.body = body; return this; }
    };
}

test('session status is active until idle or absolute duration is exceeded', () => {
    const now = Date.now();
    assert.equal(statusSesiSiswa({ loginAt: now, lastActivity: now }), null);
    assert.equal(statusSesiSiswa({ loginAt: now, lastActivity: now - cfg.KONFIGURASI.siswa.idleMs - 1 }), 'idle');
    assert.equal(statusSesiStaf({ loginAt: now - cfg.KONFIGURASI.staf.absolutMs - 100, lastActivity: now }), 'absolut');
});

test('timeout messages distinguish absolute and idle expiry for staff', () => {
    assert.match(pesanTimeout('absolut', 'staf'), /batas maksimal/);
    assert.match(pesanTimeout('idle', 'staf'), /tidak ada aktivitas/);
});

test('student timeout middleware skips anonymous requests and sets no-cache headers', () => {
    const res = mockResponse();
    let continued = false;
    siswaIdleTimeout({ session: {} }, res, () => { continued = true; });

    assert.equal(continued, true);
    assert.equal(res.headers['Cache-Control'], 'no-store, no-cache, must-revalidate, private');
});

test('student timeout middleware updates live activity and local timing data', () => {
    const now = Date.now();
    const req = { session: { siswa: { loginAt: now } } };
    const res = mockResponse();
    let continued = false;

    siswaIdleTimeout(req, res, () => { continued = true; });

    assert.equal(continued, true);
    assert.ok(req.session.siswa.lastActivity >= now);
    assert.equal(res.locals.sesiPingUrl, '/siswa/sesi/ping');
    assert.equal(res.locals.siswaIdleMs, cfg.KONFIGURASI.siswa.idleMs);
});

test('staff timeout middleware skips login and logout paths', () => {
    for (const path of ['/login', '/logout']) {
        const res = mockResponse();
        let continued = false;
        userIdleTimeout({ path, session: { user: { loginAt: Date.now(), lastActivity: Date.now() } } }, res, () => { continued = true; });
        assert.equal(continued, true);
        assert.equal(res.locals.sesiPingUrl, undefined);
    }
});

test('staff timeout middleware updates active staff session', () => {
    const req = { path: '/operator', session: { user: { loginAt: Date.now() } } };
    const res = mockResponse();
    let continued = false;
    userIdleTimeout(req, res, () => { continued = true; });

    assert.equal(continued, true);
    assert.ok(req.session.user.lastActivity > 0);
    assert.equal(res.locals.sesiPingUrl, '/sesi/ping');
});

test('ping endpoint reports unauthenticated and active session status', () => {
    const anonymousRes = mockResponse();
    pingSesi({ session: {} }, anonymousRes);
    assert.equal(anonymousRes.statusCode, 401);
    assert.equal(anonymousRes.body.expired, true);

    const activeRes = mockResponse();
    pingSesi({ session: { user: { loginAt: Date.now() } } }, activeRes);
    assert.equal(activeRes.body.ok, true);
    assert.ok(activeRes.body.sisaAbsolutMs > 0);
});
