const PEMBULATAN_DFC = 6;

function formatAngka(v) {
    return String(v).replace('.', ',');
}

function validasiMasukan(kriteriaOrder, phi) {
    if (!Array.isArray(kriteriaOrder) || kriteriaOrder.length < 2) {
        throw new Error('Perhitungan FUCOM membutuhkan minimal 2 kriteria.');
    }

    const n = kriteriaOrder.length;

    if (!Array.isArray(phi) || phi.length !== n - 1) {
        const ditemukan = Array.isArray(phi) ? phi.length : 0;
        throw new Error(`Jumlah nilai perbandingan harus ${n - 1}, tetapi ditemukan ${ditemukan}. Silakan edit dan simpan ulang data responden.`);
    }

    phi.forEach(function (v, i) {
        const pasangan = `${kriteriaOrder[i].nama} dibanding ${kriteriaOrder[i + 1].nama}`;

        if (!Number.isFinite(v) || v <= 0 || v > 9 || Math.abs(v * 100 - Math.round(v * 100)) > 1e-8) {
            throw new Error(`Nilai perbandingan "${pasangan}" tidak valid. Silakan edit data responden.`);
        }

        if (v < 1) {
            throw new Error(`Nilai perbandingan "${pasangan}" adalah ${formatAngka(v)}, kurang dari 1. Kriteria yang diurutkan lebih awal harus bernilai minimal 1 terhadap kriteria sesudahnya. Silakan edit data responden.`);
        }
    });
}

function cariRasioOptimal(phi) {
    const jumlahRasio = phi.length;
    if (jumlahRasio === 1) return { rasio: [phi[0]], dfc: 0 };

    const targetDuaLangkah = phi.slice(0, -1).map((v, i) => v * phi[i + 1]);
    const batasAtas = Math.max(1, ...phi, ...targetDuaLangkah) + 1;

    function rentangLayak(chi) {
        const rentang = phi.map(v => [Math.max(Number.EPSILON, v - chi), v + chi]);
        for (let i = 0; i < rentang.length - 1; i++) {
            const target = phi[i] * phi[i + 1];
            const produkMin = Math.max(0, target - chi);
            const produkMaks = target + chi;
            const sekarang = rentang[i];
            const berikut = rentang[i + 1];
            berikut[0] = Math.max(berikut[0], produkMin / sekarang[1]);
            berikut[1] = Math.min(berikut[1], produkMaks / sekarang[0]);
            if (berikut[0] > berikut[1]) return null;
        }
        return rentang;
    }

    let bawah = 0;
    let atas = batasAtas;
    for (let iterasi = 0; iterasi < 90; iterasi++) {
        const tengah = (bawah + atas) / 2;
        if (rentangLayak(tengah)) atas = tengah;
        else bawah = tengah;
    }

    const rentang = rentangLayak(atas);
    const rasio = Array(jumlahRasio);
    rasio[jumlahRasio - 1] = (rentang[jumlahRasio - 1][0] + rentang[jumlahRasio - 1][1]) / 2;
    for (let i = jumlahRasio - 2; i >= 0; i--) {
        const target = phi[i] * phi[i + 1];
        const produkMin = Math.max(0, target - atas);
        const produkMaks = target + atas;
        const berikut = rasio[i + 1];
        const low = Math.max(rentang[i][0], produkMin / berikut);
        const high = Math.min(rentang[i][1], produkMaks / berikut);
        rasio[i] = (low + high) / 2;
    }
    return { rasio, dfc: atas };
}

function hitungDFC(bobot, phi) {
    const n = bobot.length;
    let deviasiMaks = 0;

    for (let k = 0; k < n - 1; k++) {
        const rasioAktual = bobot[k] / bobot[k + 1];
        deviasiMaks = Math.max(deviasiMaks, Math.abs(rasioAktual - phi[k]));
    }

    for (let k = 0; k < n - 2; k++) {
        const rasioAktual = bobot[k] / bobot[k + 2];
        const rasioTarget = phi[k] * phi[k + 1];
        deviasiMaks = Math.max(deviasiMaks, Math.abs(rasioAktual - rasioTarget));
    }

    return deviasiMaks;
}

function hitungFUCOM(kriteriaOrder, comparisonValues) {
    const phi = comparisonValues;

    validasiMasukan(kriteriaOrder, phi);

    const n = kriteriaOrder.length;

    const optimal = cariRasioOptimal(phi);
    const mentah = [1];
    for (let k = 1; k < n; k++) mentah.push(mentah[k - 1] / optimal.rasio[k - 1]);
    const total = mentah.reduce(function (a, b) { return a + b; }, 0);
    const bobot = mentah.map(function (w) { return w / total; });

    const dfc = Number(hitungDFC(bobot, phi).toFixed(PEMBULATAN_DFC));

    const hasilBobot = kriteriaOrder.map(function (k, idx) {
        return {
            id_kriteria: k.id_kriteria,
            nama_kriteria: k.nama,
            bobot: bobot[idx]
        };
    });

    return { bobot: hasilBobot, dfc: dfc };
}

module.exports = { hitungFUCOM, hitungDFC };
