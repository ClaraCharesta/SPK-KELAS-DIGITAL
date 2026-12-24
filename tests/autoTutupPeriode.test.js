const test = require('node:test');
const assert = require('node:assert/strict');

const periodePath = require.resolve('../models/periodeModel');
const periodeModel = {
    tutupPeriodeKedaluwarsa: async () => 0,
    nonaktifkanAkunPeriodeDitutup: async () => 0
};
require.cache[periodePath] = { id: periodePath, filename: periodePath, loaded: true, exports: periodeModel };
const autoTutupPeriode = require('../middlewares/autoTutupPeriode');

test('auto close middleware calls downstream handler after checking expired periods', async () => {
    let closed = 0;
    let deactivated = 0;
    periodeModel.tutupPeriodeKedaluwarsa = async date => {
        assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
        closed++;
        return 0;
    };
    periodeModel.nonaktifkanAkunPeriodeDitutup = async () => { deactivated++; return 0; };
    let continued = false;

    await autoTutupPeriode({}, {}, () => { continued = true; });

    assert.equal(continued, true);
    assert.equal(closed, 1);
    assert.equal(deactivated, 1);
});

test('auto close middleware continues when the model throws', async () => {
    delete require.cache[require.resolve('../middlewares/autoTutupPeriode')];
    const freshAutoTutupPeriode = require('../middlewares/autoTutupPeriode');
    periodeModel.tutupPeriodeKedaluwarsa = async () => { throw new Error('database unavailable'); };
    let continued = false;
    const oldError = console.error;
    console.error = () => {};
    try {
        await freshAutoTutupPeriode({}, {}, () => { continued = true; });
    } finally {
        console.error = oldError;
    }
    assert.equal(continued, true);
});
