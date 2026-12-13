const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');

const url = 'http://127.0.0.1:3100/login';
const total = Number(process.env.STRESS_REQUESTS || 1500);
const concurrency = Number(process.env.STRESS_CONCURRENCY || 40);
const latencies = [];
const errors = [];
let next = 0;

async function worker() {
    while (true) {
        const index = next++;
        if (index >= total) return;
        const started = performance.now();
        try {
            const response = await fetch(url);
            const body = await response.text();
            latencies.push(performance.now() - started);
            if (response.status !== 200 || !body.includes('Kelas Digital')) {
                errors.push({ request: index + 1, status: response.status });
            }
        } catch (error) {
            errors.push({ request: index + 1, error: error.message });
        }
    }
}

function percentile(values, ratio) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * ratio) - 1)].toFixed(2));
}

async function main() {
    const start = performance.now();
    await Promise.all(Array.from({ length: concurrency }, worker));
    const durationSeconds = (performance.now() - start) / 1000;
    const report = {
        createdAt: new Date().toISOString(),
        environment: 'Isolated local staging app 127.0.0.1:3100; stage database 127.0.0.1:3307',
        target: 'GET /login (renders page and issues session-bound CSRF token)',
        requested: total,
        concurrency,
        completed: latencies.length,
        failures: errors.length,
        durationSeconds: Number(durationSeconds.toFixed(2)),
        requestsPerSecond: Number((latencies.length / durationSeconds).toFixed(2)),
        latencyMs: {
            min: latencies.length ? Number(Math.min(...latencies).toFixed(2)) : null,
            median: percentile(latencies, 0.5),
            p95: percentile(latencies, 0.95),
            p99: percentile(latencies, 0.99),
            max: latencies.length ? Number(Math.max(...latencies).toFixed(2)) : null
        },
        errorSamples: errors.slice(0, 20)
    };
    fs.writeFileSync(path.join(__dirname, '..', '.staging', 'stress-results.json'), JSON.stringify(report, null, 2));
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (errors.length) process.exitCode = 1;
}

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
