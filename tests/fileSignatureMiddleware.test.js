const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const validateFileSignature = require('../middlewares/fileSignatureMiddleware');

async function makeUpload(originalname, bytes) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'spk-upload-test-'));
    const filePath = path.join(dir, 'upload.bin');
    await fs.writeFile(filePath, bytes);
    return { dir, req: { file: { originalname, path: filePath } } };
}

function response() {
    return {
        statusCode: 200,
        body: null,
        status(code) { this.statusCode = code; return this; },
        send(body) { this.body = body; return this; }
    };
}

test('file signature middleware skips requests without a file', () => {
    let continued = false;
    validateFileSignature({}, response(), () => { continued = true; });
    assert.equal(continued, true);
});

test('file signature middleware accepts an XLSX ZIP header', async () => {
    const upload = await makeUpload('nilai.xlsx', Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]));
    try {
        const res = response();
        await new Promise((resolve, reject) => validateFileSignature(upload.req, res, error => error ? reject(error) : resolve()));
        assert.equal(res.statusCode, 200);
    } finally {
        await fs.rm(upload.dir, { recursive: true, force: true });
    }
});

test('file signature middleware accepts a PNG header', async () => {
    const upload = await makeUpload('foto.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    try {
        const res = response();
        await new Promise((resolve, reject) => validateFileSignature(upload.req, res, error => error ? reject(error) : resolve()));
        assert.equal(res.statusCode, 200);
    } finally {
        await fs.rm(upload.dir, { recursive: true, force: true });
    }
});

test('file signature middleware rejects unsupported extension and removes upload', async () => {
    const upload = await makeUpload('payload.exe', Buffer.from('not allowed'));
    try {
        const res = response();
        validateFileSignature(upload.req, res, () => assert.fail('next must not run'));
        await new Promise(setImmediate);
        assert.equal(res.statusCode, 415);
        await assert.rejects(fs.access(upload.req.file.path));
    } finally {
        await fs.rm(upload.dir, { recursive: true, force: true });
    }
});

test('file signature middleware rejects a content and extension mismatch', async () => {
    const upload = await makeUpload('foto.jpg', Buffer.from('not an image'));
    try {
        const res = response();
        validateFileSignature(upload.req, res, () => assert.fail('next must not run'));
        await new Promise(resolve => setTimeout(resolve, 10));
        await new Promise(setImmediate);
        assert.equal(res.statusCode, 415);
        await assert.rejects(fs.access(upload.req.file.path));
    } finally {
        await fs.rm(upload.dir, { recursive: true, force: true });
    }
});

test('file signature middleware forwards filesystem errors to next', async () => {
    const req = { file: { originalname: 'foto.png', path: path.join(os.tmpdir(), 'missing-spk-test-file') } };
    const error = await new Promise(resolve => validateFileSignature(req, response(), resolve));
    assert.ok(error instanceof Error);
});
