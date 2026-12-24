const db = require('../config/database');
const { dataPhiLama } = require('./fucomPhi');

const DFC_THRESHOLD = 0.025;

async function cekBobotFinal(id_periode) {
    const [[r]] = await db.query(
        'SELECT COUNT(*) AS jumlah, MAX(nilai_dfc) AS dfc FROM bobot_kriteria WHERE id_periode = ?',
        [id_periode]
    );

    if (!r || Number(r.jumlah) === 0) return false;
    if (r.dfc === null || r.dfc === undefined) return false;

    const [phiRows] = await db.query(
        'SELECT nilai_perbandingan FROM perbandingan_fucom WHERE id_periode = ? ORDER BY peringkat_asal ASC',
        [id_periode]
    );
    if (dataPhiLama(phiRows)) return false;

    return parseFloat(r.dfc) < DFC_THRESHOLD;
}

module.exports = { cekBobotFinal, DFC_THRESHOLD };
