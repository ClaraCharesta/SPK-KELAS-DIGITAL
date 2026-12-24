const test = require('node:test');
const assert = require('node:assert/strict');
const { generatePasswordAcak } = require('../utils/passwordSiswa');

test('generated student password is eight characters and contains a letter and digit', () => {
    for (let i = 0; i < 100; i++) {
        const password = generatePasswordAcak();
        assert.equal(password.length, 8);
        assert.match(password, /^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789]{8}$/);
        assert.match(password, /[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz]/);
        assert.match(password, /[2-9]/);
    }
});
