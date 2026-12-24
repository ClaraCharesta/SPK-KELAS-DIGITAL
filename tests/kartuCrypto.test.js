process.env.KARTU_KEY = process.env.KARTU_KEY || '0123456789abcdef'.repeat(4);

const test = require('node:test');
const assert = require('node:assert/strict');
const { enkripsi, dekripsi } = require('../utils/kartuCrypto');

test('card crypto encrypts and decrypts text including Indonesian characters', () => {
    const plaintext = 'Akun siswa: Siti Nurhaliza – Padang';
    assert.equal(dekripsi(enkripsi(plaintext)), plaintext);
});

test('card crypto rejects malformed encrypted format', () => {
    assert.throws(() => dekripsi('bukan-format-valid'), /Format teks terenkripsi tidak valid/);
});

test('card crypto rejects invalid IV and authentication tag sizes', () => {
    const invalidIv = Buffer.from('short').toString('base64');
    const validTag = Buffer.alloc(16).toString('base64');
    assert.throws(() => dekripsi(`${invalidIv}.${validTag}.YQ==`), /Data enkripsi tidak valid/);
});

test('card crypto detects tampering with encrypted content', () => {
    const encrypted = enkripsi('secret').split('.');
    const bytes = Buffer.from(encrypted[2], 'base64');
    if (bytes.length === 0) {
        encrypted[2] = Buffer.from('x').toString('base64');
    } else {
        bytes[0] ^= 1;
        encrypted[2] = bytes.toString('base64');
    }
    assert.throws(() => dekripsi(encrypted.join('.')));
});
