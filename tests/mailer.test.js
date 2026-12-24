process.env.NODE_ENV = 'test';
process.env.STAGE_MAIL_SINK = 'true';
process.env.EMAIL_USER = 'noreply@example.test';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { sendDefaultPasswordEmail } = require('../utils/mailer');

test('password reset mail sink stores escaped HTML in an isolated outbox', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'spk-mail-test-'));
    const previousCwd = process.cwd();
    process.chdir(dir);
    try {
        await sendDefaultPasswordEmail('student@example.test', '<Siswa>', 'ABC12345');
        const files = await fs.readdir(path.join(dir, '.staging', 'mail-outbox'));
        assert.equal(files.length, 1);
        const saved = JSON.parse(await fs.readFile(path.join(dir, '.staging', 'mail-outbox', files[0]), 'utf8'));
        assert.equal(saved.to, 'student@example.test');
        assert.match(saved.html, /&lt;Siswa&gt;/);
        assert.match(saved.html, /ABC12345/);
        assert.match(saved.subject, /Password Akun Telah Direset/);
    } finally {
        process.chdir(previousCwd);
        await fs.rm(dir, { recursive: true, force: true });
    }
});
