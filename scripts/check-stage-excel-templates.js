const ExcelJS = require('exceljs');
const fs = require('node:fs');
const path = require('node:path');

const BASE = 'http://127.0.0.1:3100';

async function main() {
    const loginPage = await fetch(`${BASE}/login`);
    const html = await loginPage.text();
    const session = loginPage.headers.getSetCookie().find((value) => value.startsWith('connect.sid='))?.split(';')[0];
    const token = html.match(/name="_csrf"\s+value="([a-f0-9]{64})"/i)?.[1];
    if (!session || !token) throw new Error('Could not initialize an operator login session.');

    const login = await fetch(`${BASE}/login`, {
        method: 'POST',
        redirect: 'manual',
        headers: { Cookie: session, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ username: 'stage_operator', password: 'Stage-Operator-123', _csrf: token })
    });
    if (login.status !== 302 || login.headers.get('location') !== '/dashboard') {
        throw new Error(`Operator staging login returned ${login.status} to ${login.headers.get('location') || 'no location'}.`);
    }
    const cookie = login.headers.getSetCookie().find((value) => value.startsWith('connect.sid='))?.split(';')[0] || session;
    const routes = ['/operator/siswa/template', '/operator/nilai/template'];
    const results = [];

    for (const route of routes) {
        const response = await fetch(`${BASE}${route}`, { headers: { Cookie: cookie }, redirect: 'manual' });
        if (response.status !== 200) throw new Error(`${route} returned ${response.status} to ${response.headers.get('location') || 'no location'}.`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error(`${route} response was not an XLSX zip archive.`);
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(bytes);
        const sheet = workbook.worksheets[0];
        if (!sheet || sheet.rowCount < 1 || sheet.columnCount < 1) throw new Error(`${route} returned an empty workbook.`);
        results.push({ route, status: response.status, contentType: response.headers.get('content-type'), bytes: bytes.length, worksheet: sheet.name, rows: sheet.rowCount, columns: sheet.columnCount, passed: true });
        process.stdout.write(`${route}: ${bytes.length} bytes, worksheet ${sheet.name}, ${sheet.rowCount} rows, ${sheet.columnCount} columns\n`);
    }
    fs.writeFileSync(path.join(__dirname, '..', '.staging', 'excel-template-results.json'), JSON.stringify({ createdAt: new Date().toISOString(), passed: true, results }, null, 2));
}

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
