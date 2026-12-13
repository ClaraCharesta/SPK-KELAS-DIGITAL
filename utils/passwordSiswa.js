const crypto = require('crypto');

const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
const ANGKA = '23456789';
const PANJANG = 8;

function acakDari(set) {
    return set[crypto.randomInt(0, set.length)];
}

function generatePasswordAcak() {
    const semua = HURUF + ANGKA;
    const hasil = [acakDari(HURUF), acakDari(ANGKA)];

    while (hasil.length < PANJANG) {
        hasil.push(acakDari(semua));
    }

    for (let i = hasil.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
    }

    return hasil.join('');
}

module.exports = { generatePasswordAcak };