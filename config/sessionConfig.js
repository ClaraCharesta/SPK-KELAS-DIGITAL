function angkaPositif(nilai, bawaan) {
    const n = Number(nilai);
    return n > 0 ? n : bawaan;
}

function buatKonfigurasi(idleMenit, absolutJam, peringatanDetik) {
    return {
        idleMenit,
        idleMs: idleMenit * 60 * 1000,
        absolutJam,
        absolutMs: absolutJam * 60 * 60 * 1000,
        peringatanDetik,
        peringatanMs: peringatanDetik * 1000
    };
}

const SISWA_IDLE_MENIT = angkaPositif(process.env.SISWA_IDLE_MENIT, 15);
const SISWA_ABSOLUT_JAM = angkaPositif(process.env.SISWA_ABSOLUT_JAM, 8);
const SISWA_PERINGATAN_DETIK = angkaPositif(process.env.SISWA_PERINGATAN_DETIK, 60);

const STAF_IDLE_MENIT = angkaPositif(process.env.STAF_IDLE_MENIT, 15);
const STAF_ABSOLUT_JAM = angkaPositif(process.env.STAF_ABSOLUT_JAM, 8);
const STAF_PERINGATAN_DETIK = angkaPositif(process.env.STAF_PERINGATAN_DETIK, 60);

const SESSION_SECRET = process.env.SESSION_SECRET || '';
if (SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET wajib berisi minimal 32 karakter.');
}

module.exports = {
    KONFIGURASI: {
        siswa: buatKonfigurasi(SISWA_IDLE_MENIT, SISWA_ABSOLUT_JAM, SISWA_PERINGATAN_DETIK),
        staf: buatKonfigurasi(STAF_IDLE_MENIT, STAF_ABSOLUT_JAM, STAF_PERINGATAN_DETIK)
    },

    SISWA_IDLE_MENIT,
    SISWA_IDLE_MS: SISWA_IDLE_MENIT * 60 * 1000,

    SISWA_ABSOLUT_JAM,
    SISWA_ABSOLUT_MS: SISWA_ABSOLUT_JAM * 60 * 60 * 1000,

    SISWA_PERINGATAN_MS: SISWA_PERINGATAN_DETIK * 1000,

    SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME || 'connect.sid',
    SESSION_SECRET
};
