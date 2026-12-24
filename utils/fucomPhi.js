const PILIHAN_PHI = [
    { nilai: 1, label: 'Sama penting' },
    { nilai: 1.25, label: 'Sedikit lebih penting' },
    { nilai: 1.5, label: 'Lebih penting' },
    { nilai: 2, label: 'Jauh lebih penting' }
];

function nilaiPhiValid(nilai) {
    return PILIHAN_PHI.some(function (pilihan) {
        return Number(nilai) === pilihan.nilai;
    });
}

function dataPhiLama(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return false;
    return rows.some(function (row) {
        return !nilaiPhiValid(row.nilai_perbandingan);
    });
}

function labelPhiTerdekat(nilai) {
    const n = Number(nilai);
    if (!Number.isFinite(n) || n < 1 || n > 9) return 'Nilai perlu ditinjau';
    return PILIHAN_PHI.reduce(function (terbaik, pilihan) {
        return Math.abs(pilihan.nilai - n) < Math.abs(terbaik.nilai - n) ? pilihan : terbaik;
    }, PILIHAN_PHI[0]).label;
}

function nilaiPhiTerdekat(nilai) {
    const n = Number(nilai);
    if (!Number.isFinite(n) || n < 1 || n > 9) return '';
    return PILIHAN_PHI.reduce(function (terbaik, pilihan) {
        return Math.abs(pilihan.nilai - n) < Math.abs(terbaik.nilai - n) ? pilihan : terbaik;
    }, PILIHAN_PHI[0]).nilai.toFixed(2);
}

module.exports = { PILIHAN_PHI, nilaiPhiValid, dataPhiLama, labelPhiTerdekat, nilaiPhiTerdekat };
