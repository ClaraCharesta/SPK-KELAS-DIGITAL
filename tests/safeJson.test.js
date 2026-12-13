const test = require('node:test');
const assert = require('node:assert/strict');
const safeJson = require('../utils/safeJson');

test('safeJson escapes HTML script-breaking characters and line separators', () => {
    const output = safeJson({ value: '</script>&\u2028\u2029' });

    assert.equal(output, '{"value":"\\u003c/script\\u003e\\u0026\\u2028\\u2029"}');
    assert.deepEqual(JSON.parse(output), { value: '</script>&\u2028\u2029' });
});

test('safeJson returns valid JSON for undefined values', () => {
    assert.equal(safeJson(undefined), 'null');
});
