const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');

test('reminder mail builds and sends an escaped final-day message', async () => {
    const messages = [];
    const originalCreateTransport = nodemailer.createTransport;
    nodemailer.createTransport = () => ({ sendMail: async options => { messages.push(options); return { accepted: [options.to] }; } });
    delete require.cache[require.resolve('../utils/pengingatMailer')];
    const { sendPengingatPeriodeEmail } = require('../utils/pengingatMailer');
    nodemailer.createTransport = originalCreateTransport;

    await sendPengingatPeriodeEmail('operator@example.test', '<Guru>', {
        tahunAjaran: '2026/2027',
        tanggalSelesaiText: '31 Desember 2026',
        sisaHari: 0,
        peran: 'Operator',
        tugas: ['Cek <nilai>', 'Selesaikan & finalisasi'],
        linkApp: 'https://example.test'
    });

    assert.equal(messages.length, 1);
    assert.match(messages[0].subject, /HARI INI/);
    assert.match(messages[0].html, /&lt;Guru&gt;/);
    assert.match(messages[0].html, /Cek &lt;nilai&gt;/);
    assert.match(messages[0].html, /Selesaikan &amp; finalisasi/);
    assert.match(messages[0].html, /https:\/\/example.test/);
});

test('reminder mail omits link button when no application URL is supplied', async () => {
    const messages = [];
    const nodemailer = require('nodemailer');
    const originalCreateTransport = nodemailer.createTransport;
    nodemailer.createTransport = () => ({ sendMail: async options => { messages.push(options); } });
    delete require.cache[require.resolve('../utils/pengingatMailer')];
    const { sendPengingatPeriodeEmail } = require('../utils/pengingatMailer');
    nodemailer.createTransport = originalCreateTransport;

    await sendPengingatPeriodeEmail('admin@example.test', 'Admin', {
        tahunAjaran: '2026/2027', tanggalSelesaiText: '31 Desember 2026', sisaHari: 3,
        peran: 'Admin', tugas: [], linkApp: ''
    });
    assert.match(messages[0].subject, /H-3/);
    assert.doesNotMatch(messages[0].html, /Buka Sistem/);
});
