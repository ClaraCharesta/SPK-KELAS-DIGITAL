const test = require('node:test');
const assert = require('node:assert/strict');
const temporaryAccessCode = require('../utils/temporaryAccessCode');

test('temporary access codes are random URL-safe credentials', () => {
    const codes = new Set(Array.from({ length: 500 }, temporaryAccessCode));

    assert.equal(codes.size, 500);
    for (const code of codes) {
        assert.match(code, /^[A-Za-z0-9_-]{24}$/);
    }
});
