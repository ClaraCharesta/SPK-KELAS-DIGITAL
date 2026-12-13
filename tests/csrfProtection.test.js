const test = require('node:test');
const assert = require('node:assert/strict');
const { csrfProtection, verifyMultipartCsrf } = require('../middlewares/csrfProtection');

function mockResponse() {
    return {
        locals: {},
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
        send(body) { this.body = body; return this; }
    };
}

function mockRequest(method, body = {}, headers = {}) {
    return {
        method,
        body,
        session: {},
        is: (type) => type === 'multipart/form-data' ? false : null,
        get: (name) => headers[name.toLowerCase()] || headers[name] || null,
        accepts: () => false
    };
}

test('CSRF middleware creates a session-bound token on safe page requests', () => {
    const req = mockRequest('GET');
    const res = mockResponse();
    let continued = false;

    csrfProtection(req, res, () => { continued = true; });

    assert.equal(continued, true);
    assert.match(req.session.csrfToken, /^[a-f0-9]{64}$/);
    assert.equal(res.locals.csrfToken, req.session.csrfToken);
});

test('CSRF middleware rejects a state change without the session token', () => {
    const req = mockRequest('POST');
    const res = mockResponse();
    let continued = false;

    csrfProtection(req, res, () => { continued = true; });

    assert.equal(continued, false);
    assert.equal(res.statusCode, 403);
});

test('CSRF middleware accepts matching form and request-header tokens', () => {
    for (const request of [
        mockRequest('POST', { _csrf: 'a'.repeat(64) }),
        mockRequest('POST', {}, { 'X-CSRF-Token': 'b'.repeat(64) })
    ]) {
        request.session.csrfToken = request.body._csrf || request.get('X-CSRF-Token');
        const res = mockResponse();
        let continued = false;
        csrfProtection(request, res, () => { continued = true; });
        assert.equal(continued, true);
    }
});

test('multipart uploads are checked after the parser has read their form token', () => {
    const req = mockRequest('POST', { _csrf: 'c'.repeat(64) });
    req.session.csrfToken = req.body._csrf;
    const res = mockResponse();
    let continued = false;

    verifyMultipartCsrf(req, res, () => { continued = true; });

    assert.equal(continued, true);
});
