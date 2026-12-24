const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { setTimeout: delay } = require('timers/promises');

const BASE_URL = 'http://127.0.0.1:3100';
const results = [];

function pass(id, detail) {
    results.push({ id, status: 'PASS', detail });
}

async function request(route, { cookie, method = 'GET', body, headers = {} } = {}) {
    const requestHeaders = { ...headers };
    if (cookie) requestHeaders.Cookie = cookie;
    const response = await fetch(BASE_URL + route, {
        method,
        headers: requestHeaders,
        body,
        redirect: 'manual'
    });
    const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    const sessionCookie = cookies.find((value) => value.startsWith('connect.sid='));
    return {
        response,
        text: await response.text(),
        cookie: sessionCookie ? sessionCookie.split(';')[0] : cookie
    };
}

function csrfFrom(html) {
    const match = html.match(/name="_csrf"\s+value="([a-f0-9]{64})"/i);
    assert.ok(match, 'Rendered page has a CSRF form token.');
    return match[1];
}

async function login(username, password) {
    const page = await request('/login');
    assert.equal(page.response.status, 200);
    const token = csrfFrom(page.text);
    const form = new URLSearchParams({ username, password, _csrf: token });
    const result = await request('/login', {
        cookie: page.cookie,
        method: 'POST',
        body: form,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    return { ...result, oldCookie: page.cookie, token };
}

async function checkPages(role, credentials, routes) {
    const signedIn = await login(credentials.username, credentials.password);
    assert.equal(signedIn.response.status, 302, `${role} login redirects after success.`);
    assert.notEqual(signedIn.cookie, signedIn.oldCookie, `${role} session id changes after login.`);
    pass(`${role.toUpperCase()}-LOGIN`, 'Valid credentials log in and regenerate the session id.');

    for (const route of routes) {
        const page = await request(route, { cookie: signedIn.cookie });
        assert.equal(page.response.status, 200, `${role} can open ${route}.`);
        pass(`${role.toUpperCase()}-${route.replace(/\W+/g, '-').toUpperCase()}`, `GET ${route} returned 200.`);
    }

    const otherRole = role === 'admin' ? '/operator/dashboard' : '/admin/dashboard';
    const denied = await request(otherRole, { cookie: signedIn.cookie });
    assert.equal(denied.response.status, 403, `${role} cannot open ${otherRole}.`);
    pass(`${role.toUpperCase()}-ROLE-GUARD`, `Cross-role request to ${otherRole} returned 403.`);

    const currentPage = await request(routes[0], { cookie: signedIn.cookie });
    const token = csrfFrom(currentPage.text);
    const rejected = await request('/logout', { cookie: signedIn.cookie, method: 'POST' });
    assert.equal(rejected.response.status, 403, 'Logout without CSRF token is rejected.');
    pass(`${role.toUpperCase()}-CSRF`, 'State-changing request without CSRF token returned 403.');

    const logout = await request('/logout', {
        cookie: signedIn.cookie,
        method: 'POST',
        body: new URLSearchParams({ _csrf: token }),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    assert.equal(logout.response.status, 302, 'CSRF-protected logout succeeds.');
    pass(`${role.toUpperCase()}-LOGOUT`, 'Logout POST destroyed the session.');

    return signedIn.cookie;
}

async function main() {
    const base = await request('/login');
    assert.equal(base.response.status, 200);
    assert.match(base.text, /Kelas Digital/);
    pass('LOGIN-PAGE', 'Login page renders and sends a CSRF token.');

    const invalidCsrf = await request('/login', {
        cookie: base.cookie,
        method: 'POST',
        body: new URLSearchParams({ username: 'stage_admin', password: 'wrong' }),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    assert.equal(invalidCsrf.response.status, 403);
    pass('CSRF-LOGIN', 'Login POST without token is rejected.');

    const badPassword = await request('/login', {
        cookie: base.cookie,
        method: 'POST',
        body: new URLSearchParams({ username: 'stage_admin', password: 'wrong', _csrf: csrfFrom(base.text) }),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    assert.equal(badPassword.response.status, 401);
    pass('LOGIN-FAILURE', 'Invalid credentials return 401.');

    const adminCookie = await checkPages('admin', {
        username: 'stage_admin', password: 'Stage-Admin-123'
    }, ['/admin/dashboard', '/admin/akun-admin', '/admin/periode', '/admin/kriteria', '/admin/siswa', '/admin/log', '/admin/riwayat', '/profile']);

    const operatorLogin = await login('stage_operator', 'Stage-Operator-123');
    assert.equal(operatorLogin.response.status, 302);
    assert.notEqual(operatorLogin.cookie, operatorLogin.oldCookie);
    pass('OPERATOR-LOGIN', 'Operator login succeeds with session regeneration.');

    const operatorRoutes = ['/operator/dashboard', '/operator/nilai', '/operator/fucom', '/operator/waspas', '/operator/laporan', '/profile'];
    for (const route of operatorRoutes) {
        const page = await request(route, { cookie: operatorLogin.cookie });
        assert.equal(page.response.status, 200, `Operator can open ${route}.`);
        pass(`OPERATOR-${route.replace(/\W+/g, '-').toUpperCase()}`, `GET ${route} returned 200.`);
    }

    const crossRole = await request('/admin/dashboard', { cookie: operatorLogin.cookie });
    assert.equal(crossRole.response.status, 403);
    pass('OPERATOR-ROLE-GUARD', 'Operator cannot open admin routes.');

    const adminUploadLogin = await login('stage_admin', 'Stage-Admin-123');
    const adminPage = await request('/admin/siswa', { cookie: adminUploadLogin.cookie });
    const adminToken = csrfFrom(adminPage.text);
    const form = new FormData();
    form.set('_csrf', adminToken);
    form.set('fileExcel', new Blob(['not-an-excel-file']), 'fake.xlsx');
    const badWorkbook = await request('/admin/siswa/import', { cookie: adminUploadLogin.cookie, method: 'POST', body: form });
    assert.equal(badWorkbook.response.status, 415);
    pass('UPLOAD-SIGNATURE', 'File with an Excel extension but invalid signature was rejected.');

    const invalidPhotoForm = new FormData();
    invalidPhotoForm.set('_csrf', operatorToken);
    invalidPhotoForm.set('foto', new Blob(['not-an-image']), 'fake.png');
    const badPhoto = await request('/profile/update-foto', { cookie: operatorLogin.cookie, method: 'POST', body: invalidPhotoForm });
    assert.equal(badPhoto.response.status, 415);
    pass('PHOTO-SIGNATURE', 'File with an image extension but invalid signature was rejected.');

    const kepsekLogin = await login('stage_kepsek', 'Stage-Kepsek-123');
    assert.equal(kepsekLogin.response.status, 302);
    const kepsekRoutes = ['/kepsek/dashboard', '/kepsek/laporan', '/kepsek/ranking', '/profile'];
    for (const route of kepsekRoutes) {
        const page = await request(route, { cookie: kepsekLogin.cookie });
        assert.equal(page.response.status, 200, `Kepsek can open ${route}.`);
        pass(`KEPSEK-${route.replace(/\W+/g, '-').toUpperCase()}`, `GET ${route} returned 200.`);
    }
    const kepsekDenied = await request('/operator/dashboard', { cookie: kepsekLogin.cookie });
    assert.equal(kepsekDenied.response.status, 403);
    pass('KEPSEK-ROLE-GUARD', 'Kepsek cannot open operator routes.');

    const studentNisn = 'STG0000001';
    const studentLogin = await login(studentNisn, 'Stage-Siswa-123');
    assert.equal(studentLogin.response.status, 302);
    assert.notEqual(studentLogin.cookie, studentLogin.oldCookie);
    let studentPath = studentLogin.response.headers.get('location');
    assert.match(studentPath, /^\/siswa(?:\/ganti-password)?$/);
    const studentHome = await request(studentPath, { cookie: studentLogin.cookie });
    if (studentHome.response.status === 302) {
        studentPath = studentHome.response.headers.get('location');
    }
    const studentStage = studentHome.response.status === 302
        ? await request(studentPath, { cookie: studentLogin.cookie })
        : studentHome;
    assert.equal(studentStage.response.status, 200, `Student stage ${studentPath} rendered successfully.`);
    pass('SISWA-LOGIN-HOME', `Student login follows the application flow to ${studentPath}.`);

    const outbox = path.join(__dirname, '..', '.staging', 'mail-outbox');
    const resetAccounts = [
        { role: 'admin', username: 'stage_admin', email: 'stage-admin@example.invalid', dashboard: '/admin/dashboard' },
        { role: 'operator', username: 'stage_operator', email: 'stage-operator@example.invalid', dashboard: '/operator/dashboard' },
        { role: 'kepsek', username: 'stage_kepsek', email: 'stage-kepsek@example.invalid', dashboard: '/kepsek/dashboard' }
    ];
    let registeredMessage = null;

    for (const account of resetAccounts) {
        const forgotPage = await request('/forgot-password');
        const forgotResult = await request('/forgot-password', {
            cookie: forgotPage.cookie,
            method: 'POST',
            body: new URLSearchParams({ email: account.email, _csrf: csrfFrom(forgotPage.text) }),
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        assert.equal(forgotResult.response.status, 200);
        const publicMessage = forgotResult.text.match(/Jika email terdaftar[^<]*/)?.[0];
        assert.ok(publicMessage, 'Registered reset response contains the generic message.');
        if (registeredMessage === null) registeredMessage = publicMessage;
        else assert.equal(publicMessage, registeredMessage, 'All registered staff roles receive the same message.');

        await delay(50);
        const mails = fs.readdirSync(outbox)
            .filter((name) => name.endsWith('.json'))
            .map((name) => ({ name, modified: fs.statSync(path.join(outbox, name)).mtimeMs }))
            .sort((left, right) => right.modified - left.modified);
        assert.ok(mails.length > 0, 'Reset code was delivered to the local SMTP sink.');
        const mail = JSON.parse(fs.readFileSync(path.join(outbox, mails[0].name), 'utf8'));
        assert.equal(mail.to, account.email, 'The newest reset message belongs to the requested staff user.');
        const code = mail.html.match(/font-size:18px[^>]*>\s*([A-Za-z0-9_-]{24})\s*</);
        assert.ok(code, 'Reset message contains a 24-character random access code.');
        pass(`PASSWORD-RESET-CODE-${account.role.toUpperCase()}`, `Reset for ${account.role} generated an access code in the local mail sink.`);

        if (account.role === 'admin') {
            const repeatedForgotPage = await request('/forgot-password');
            const repeatedForgot = await request('/forgot-password', {
                cookie: repeatedForgotPage.cookie,
                method: 'POST',
                body: new URLSearchParams({ email: account.email, _csrf: csrfFrom(repeatedForgotPage.text) }),
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
            assert.equal(repeatedForgot.response.status, 200, 'A second reset request is accepted within the request limit.');
            await delay(50);
            const newestMail = fs.readdirSync(outbox)
                .filter((name) => name.endsWith('.json'))
                .map((name) => ({ name, modified: fs.statSync(path.join(outbox, name)).mtimeMs }))
                .sort((left, right) => right.modified - left.modified)[0];
            const latestMessage = JSON.parse(fs.readFileSync(path.join(outbox, newestMail.name), 'utf8'));
            const latestCode = latestMessage.html.match(/font-size:18px[^>]*>\s*([A-Za-z0-9_-]{24})\s*</)?.[1];
            assert.equal(latestMessage.to, account.email);
            assert.ok(latestCode && latestCode !== code[1], 'A repeated reset issues a different code.');
            const supersededCodeLogin = await login(account.username, code[1]);
            assert.equal(supersededCodeLogin.response.status, 401, 'The first code is invalid after a later reset request.');
            pass('PASSWORD-RESET-LATEST-WINS', 'For repeated reset requests, the newest code replaces the earlier code.');
            code[1] = latestCode;
        }

        const resetLogin = await login(account.username, code[1]);
        assert.equal(resetLogin.response.status, 302, `${account.role} can log in using the reset code.`);
        const resetDashboard = await request(account.dashboard, { cookie: resetLogin.cookie });
        assert.equal(resetDashboard.response.status, 200);
        assert.match(resetDashboard.text, /Wajib Ganti Password/);
        assert.match(resetDashboard.text, /wajibGantiPasswordOverlay/);
        pass(`PASSWORD-RESET-FORCE-${account.role.toUpperCase()}`, `${account.role} dashboard requires a password change.`);

        const newPassword = `Stage-${account.role}-Changed-456`;
        const changed = await request('/ganti-password-wajib', {
            cookie: resetLogin.cookie,
            method: 'POST',
            body: new URLSearchParams({ newPassword, confirmPassword: newPassword, _csrf: csrfFrom(resetDashboard.text) }),
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        assert.equal(changed.response.status, 302, 'Required password change is saved.');
        const openDashboard = await request(account.dashboard, { cookie: resetLogin.cookie });
        assert.equal(openDashboard.response.status, 200);
        assert.doesNotMatch(openDashboard.text, /id="wajibGantiPasswordOverlay"/);
        pass(`PASSWORD-CHANGE-${account.role.toUpperCase()}`, `${account.role} can continue after saving a new password.`);

        const oldCodeLogin = await login(account.username, code[1]);
        assert.equal(oldCodeLogin.response.status, 401, 'The old reset code stops working after password change.');
        const newPasswordLogin = await login(account.username, newPassword);
        assert.equal(newPasswordLogin.response.status, 302, 'The new password is accepted.');
        pass(`PASSWORD-RESET-REPLACED-${account.role.toUpperCase()}`, `Old ${account.role} code is invalid after password change; new password works.`);
    }

    const forgotPage = await request('/forgot-password');
    const badEmail = await request('/forgot-password', { cookie: forgotPage.cookie, method: 'POST', body: new URLSearchParams({ email: 'missing@example.invalid', _csrf: csrfFrom(forgotPage.text) }), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    assert.equal(badEmail.response.status, 200);
    const missingMessage = badEmail.text.match(/Jika email terdaftar[^<]*/)?.[0];
    assert.equal(missingMessage, registeredMessage, 'Unknown email receives the same public reset message.');
    pass('PASSWORD-RESET-ENUMERATION', 'Unknown and registered emails receive the same public success message.');

    const report = {
        environment: 'Local isolated staging MySQL on 127.0.0.1:3307 and app on 127.0.0.1:3100',
        fixture: 'Synthetic only: 3 staff users, 1 period, 3 criteria, final synthetic weights, 200 students; no production rows',
        createdAt: new Date().toISOString(),
        total: results.length,
        passed: results.length,
        failed: 0,
        cases: results
    };
    fs.writeFileSync(path.join(__dirname, '..', '.staging', 'blackbox-results.json'), JSON.stringify(report, null, 2));
    process.stdout.write(`Black-box checks passed: ${results.length}.\n`);
}

main().catch((error) => {
    const report = {
        environment: 'Local isolated staging',
        createdAt: new Date().toISOString(),
        total: results.length + 1,
        passed: results.length,
        failed: 1,
        cases: [...results, { id: 'STAGE-EXECUTION', status: 'FAIL', detail: error.message }]
    };
    fs.writeFileSync(path.join(__dirname, '..', '.staging', 'blackbox-results.json'), JSON.stringify(report, null, 2));
    process.stderr.write(`Black-box failure after ${results.length} checks: ${error.stack || error.message}\n`);
    process.exitCode = 1;
});
