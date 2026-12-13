const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');

const BASE = 'http://127.0.0.1:3100';
const resultsPath = path.join(__dirname, '..', '.staging', 'nfr-results.json');
const roles = [
    { username: 'stage_admin', password: 'Stage-admin-Changed-456', route: '/admin/dashboard' },
    { username: 'stage_operator', password: 'Stage-operator-Changed-456', route: '/operator/dashboard' },
    { username: 'stage_kepsek', password: 'Stage-kepsek-Changed-456', route: '/kepsek/dashboard' }
];

function cookieFrom(response, previous = '') {
    const values = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    const session = values.find((value) => value.startsWith('connect.sid='));
    return session ? session.split(';')[0] : previous;
}

function tokenFrom(html) {
    const token = html.match(/name="_csrf"\s+value="([a-f0-9]{64})"/i)?.[1];
    if (!token) throw new Error('Could not read a CSRF token from the login form.');
    return token;
}

async function login(user) {
    const page = await fetch(`${BASE}/login`);
    if (page.status !== 200) throw new Error(`Login form for ${user.username} returned ${page.status}.`);
    const html = await page.text();
    const cookie = cookieFrom(page);
    const response = await fetch(`${BASE}/login`, {
        method: 'POST',
        redirect: 'manual',
        headers: {
            Cookie: cookie,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({ username: user.username, password: user.password, _csrf: tokenFrom(html) })
    });
    if (response.status !== 302 || response.headers.get('location') !== '/dashboard') {
        throw new Error(`Staging login for ${user.username} returned ${response.status} to ${response.headers.get('location') || 'no location'}.`);
    }
    return { ...user, cookie: cookieFrom(response, cookie) };
}

function percentile(values, ratio) {
    const sorted = [...values].sort((left, right) => left - right);
    return sorted.length ? Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * ratio) - 1)].toFixed(2)) : null;
}

async function executeProfile(profile, targets) {
    const latencies = [];
    const failures = [];
    const deadline = profile.durationMs ? performance.now() + profile.durationMs : null;
    let nextRequest = 0;
    const started = performance.now();

    async function worker(workerIndex) {
        while (deadline ? performance.now() < deadline : nextRequest < profile.total) {
            const index = nextRequest++;
            const target = targets[index % targets.length];
            const time = performance.now();
            try {
                const response = await fetch(`${BASE}${target.route}`, {
                    headers: { Cookie: target.cookie },
                    redirect: 'manual'
                });
                const body = await response.text();
                const elapsedMs = performance.now() - time;
                latencies.push(elapsedMs);
                if (response.status !== 200 || !body.includes('Kelas Digital')) {
                    failures.push({ request: index + 1, route: target.route, status: response.status, location: response.headers.get('location'), bodyLength: body.length });
                }
            } catch (error) {
                failures.push({ request: index + 1, route: target.route, error: error.message });
            }
            if (profile.pauseMs) await new Promise((resolve) => setTimeout(resolve, profile.pauseMs));
        }
    }

    await Promise.all(Array.from({ length: profile.concurrency }, (_, index) => worker(index)));
    const elapsedSeconds = (performance.now() - started) / 1000;
    return {
        name: profile.name,
        targets: [...new Set(targets.map((target) => target.route))],
        requested: nextRequest,
        concurrency: profile.concurrency,
        durationSeconds: Number(elapsedSeconds.toFixed(2)),
        requestsPerSecond: Number((latencies.length / elapsedSeconds).toFixed(2)),
        failures: failures.length,
        latencyMs: {
            min: latencies.length ? Number(Math.min(...latencies).toFixed(2)) : null,
            median: percentile(latencies, 0.5),
            p95: percentile(latencies, 0.95),
            p99: percentile(latencies, 0.99),
            max: latencies.length ? Number(Math.max(...latencies).toFixed(2)) : null
        },
        errorSamples: failures.slice(0, 20),
        passed: failures.length === 0
    };
}

async function main() {
    const authenticatedRoles = await Promise.all(roles.map(login));
    const loginTarget = { route: '/login', cookie: '' };
    const profiles = [
        { name: 'read-baseline', total: 300, concurrency: 1 },
        { name: 'authenticated-mixed-load', total: 1800, concurrency: 30 },
        { name: 'authenticated-stress-peak', total: 4000, concurrency: 80 },
        { name: 'authenticated-soak', durationMs: 90000, concurrency: 15, pauseMs: 150 }
    ];
    const checks = [];
    const baseline = await fetch(`${BASE}/login`);
    const setCookies = baseline.headers.getSetCookie ? baseline.headers.getSetCookie() : [];
    const sessionCookie = setCookies.find((value) => value.startsWith('connect.sid=')) || '';
    checks.push({
        name: 'session-cookie-flags',
        passed: baseline.status === 200 && /HttpOnly/i.test(sessionCookie) && /SameSite=Lax/i.test(sessionCookie),
        status: baseline.status,
        cookieFlags: sessionCookie ? sessionCookie.split(';').slice(1).map((value) => value.trim()) : []
    });
    const securityHeaders = {
        xPoweredByAbsent: !baseline.headers.has('x-powered-by'),
        contentTypeNosniff: baseline.headers.get('x-content-type-options') === 'nosniff',
        frameDenied: baseline.headers.get('x-frame-options') === 'DENY',
        referrerPolicy: baseline.headers.get('referrer-policy') === 'strict-origin-when-cross-origin',
        permissionsPolicyPresent: Boolean(baseline.headers.get('permissions-policy'))
    };
    checks.push({
        name: 'security-response-headers',
        passed: Object.values(securityHeaders).every(Boolean),
        headers: securityHeaders
    });
    const csrfResponse = await fetch(`${BASE}/login`, {
        method: 'POST',
        headers: { Cookie: sessionCookie, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ username: 'stage_admin', password: 'invalid' })
    });
    checks.push({ name: 'csrf-rejection', passed: csrfResponse.status === 403, status: csrfResponse.status });
    const missingRoute = await fetch(`${BASE}/route-tidak-ada-nfr`, { redirect: 'manual' });
    const missingBody = await missingRoute.text();
    checks.push({
        name: 'invalid-route-handling',
        passed: missingRoute.status === 302 && missingRoute.headers.get('location') === '/login' && !/stack trace|node_modules[\\/]express/i.test(missingBody),
        status: missingRoute.status,
        location: missingRoute.headers.get('location')
    });
    const reports = [];
    for (const profile of profiles) {
        const targets = profile.name === 'read-baseline'
            ? [loginTarget]
            : authenticatedRoles;
        const report = await executeProfile(profile, targets);
        reports.push(report);
        process.stdout.write(`${report.name}: ${report.requested} requests, ${report.failures} failures, p95 ${report.latencyMs.p95} ms\n`);
    }
    const result = {
        createdAt: new Date().toISOString(),
        environment: 'Isolated local staging only; app 127.0.0.1:3100, MySQL 127.0.0.1:3307, synthetic data',
        disclaimer: 'Single-machine measurements. Not a production capacity or security certification.',
        checks,
        profiles: reports,
        passed: checks.every((check) => check.passed) && reports.every((report) => report.passed)
    };
    fs.writeFileSync(resultsPath, JSON.stringify(result, null, 2));
    process.stdout.write(`NFR suite ${result.passed ? 'passed' : 'has failures'}; results: ${resultsPath}\n`);
    if (!result.passed) process.exitCode = 1;
}

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
