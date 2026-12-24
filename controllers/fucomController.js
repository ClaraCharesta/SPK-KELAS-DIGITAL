const fucomModel = require('../models/fucomModel');
const periodeModel = require('../models/periodeModel');
const userModel = require('../models/userModel');
const { hitungFUCOM } = require('../utils/fucomCalculator');
const { cekTerkunci } = require('../utils/lockHelper');
const { isPeriodeSudahMulai, pesanBelumMulai } = require('../utils/periodeHelper');
const { PILIHAN_PHI, nilaiPhiValid, dataPhiLama, labelPhiTerdekat, nilaiPhiTerdekat } = require('../utils/fucomPhi');

const DFC_THRESHOLD = 0.025;
const BATAS_BOBOT_MINIMUM = 0.03;

async function ambilNamaResponden(req) {
    let nama = '';
    try {
        const userData = await userModel.getById(req.session.user.id_user);
        nama = userData && userData.nama ? String(userData.nama).trim() : '';
    } catch (e) {
        console.error('Gagal mengambil nama profil:', e);
    }
    return nama || String(req.session.user.nama || '').trim();
}

function parseDanValidasiPayload(body, kriteriaList) {
    const { id_kriteria_urutan, nilai_phi } = body;

    if (!id_kriteria_urutan) {
        return { errorMsg: 'Data tidak lengkap.' };
    }

    const urutanKriteria = (Array.isArray(id_kriteria_urutan) ? id_kriteria_urutan : [id_kriteria_urutan])
        .map(function (v) { return String(v); });

    const idSet = new Set(urutanKriteria);
    if (idSet.size !== urutanKriteria.length) {
        return { errorMsg: 'Setiap kriteria hanya boleh dipilih satu kali dalam urutan peringkat.' };
    }

    const idValid = new Set(kriteriaList.map(function (k) { return String(k.id_kriteria); }));
    if (urutanKriteria.length !== idValid.size || !urutanKriteria.every(function (id) { return idValid.has(id); })) {
        return { errorMsg: 'Urutan kriteria tidak valid. Pastikan semua kriteria dipilih tepat satu kali.' };
    }

    const phi = (Array.isArray(nilai_phi) ? nilai_phi : (nilai_phi === undefined ? [] : [nilai_phi]))
        .map(function (nilai) { return Number(String(nilai).replace(',', '.')); });
    if (phi.length !== urutanKriteria.length - 1 || !phi.every(nilaiPhiValid)) {
        return { errorMsg: 'Pilih tingkat kepentingan untuk setiap pasangan kriteria.' };
    }

    const dataPerbandingan = [];
    for (let i = 0; i < urutanKriteria.length - 1; i++) {
        dataPerbandingan.push({
            id_kriteria_asal: urutanKriteria[i],
            id_kriteria_pembanding: urutanKriteria[i + 1],
            peringkat_asal: i + 1,
            nilai_perbandingan: phi[i].toFixed(2)
        });
    }

    return { dataPerbandingan };
}

// Pratinjau dihitung dari data perbandingan yang tersimpan di database,
// sehingga hasilnya tetap ada walau halaman dimuat ulang, logout, atau server restart.
function buatPratinjau(id_periode, namaResponden, perbandinganData) {
    const kriteriaOrder = perbandinganData.map(function (row) {
        return { id_kriteria: row.id_kriteria_asal, nama: row.nama_kriteria_asal };
    });
    const barisAkhir = perbandinganData[perbandinganData.length - 1];
    kriteriaOrder.push({
        id_kriteria: barisAkhir.id_kriteria_pembanding,
        nama: barisAkhir.nama_kriteria_pembanding
    });

    const phi = perbandinganData.map(function (row) { return parseFloat(row.nilai_perbandingan); });
    const hasil = hitungFUCOM(kriteriaOrder, phi);
    const bobotDiBawahBatas = hasil.bobot.filter(function (item) {
        return Number(item.bobot) < BATAS_BOBOT_MINIMUM - 1e-9;
    });

    return {
        id_periode: Number(id_periode),
        bobot: hasil.bobot,
        dfc: hasil.dfc,
        sidikJari: fucomModel.buatSidikJari(perbandinganData),
        namaResponden,
        lolosDfc: Number(hasil.dfc) < DFC_THRESHOLD,
        lolosBatasBobot: bobotDiBawahBatas.length === 0,
        bobotDiBawahBatas: bobotDiBawahBatas.map(function (item) { return item.nama_kriteria; })
    };
}

const PESAN_TOLAK = {
    sudah_ada: 'Data responden sudah ada (kemungkinan baru saja disimpan). Muat ulang halaman, lalu gunakan tombol Edit jika ingin mengubahnya.',
    final: 'Bobot kriteria sudah dihitung dan konsisten. Data responden tidak dapat diubah lagi.',
    tidak_ada: 'Data responden tidak ditemukan. Muat ulang halaman terlebih dahulu.'
};

const fucomController = {
    async index(req, res) {
        try {
            const periode = await periodeModel.getActivePeriode();
            const namaResponden = await ambilNamaResponden(req);

            if (!periode || !isPeriodeSudahMulai(periode)) {
                return res.render('operator/fucom', {
                    user: req.session.user,
                    activePage: 'fucom',
                    pageTitle: 'Perhitungan FUCOM',
                    kriteriaList: [],
                    respondenList: [],
                    dataResponden: {},
                    bobotFinal: [],
                    dfcKonsisten: false,
                    pemetaanLegacyPhi: false,
                    previewFUCOM: null,
                    pilihanPhi: PILIHAN_PHI,
                    labelPhiTerdekat,
                    nilaiPhiTerdekat,
                    namaResponden,
                    error: !periode ? 'Belum ada periode seleksi aktif.' : pesanBelumMulai(periode),
                    success: null,
                    terkunci: false
                });
            }

            const kriteriaList = await fucomModel.getKriteria(periode.id_periode);
            const respondenList = await fucomModel.getRespondenList(periode.id_periode);

            const dataResponden = {};
            for (const nama of respondenList) {
                dataResponden[nama] = await fucomModel.getPerbandinganByResponden(
                    periode.id_periode,
                    nama
                );
            }
            const pemetaanLegacyPhi = respondenList.some(function (nama) {
                return dataPhiLama(dataResponden[nama]);
            });

            const bobotFinalTersimpan = await fucomModel.getBobotFinal(periode.id_periode);

            let dfcKonsisten = false;
            if (bobotFinalTersimpan.length > 0) {
                dfcKonsisten = parseFloat(bobotFinalTersimpan[0].nilai_dfc) < DFC_THRESHOLD;
            }
            const bobotFinal = pemetaanLegacyPhi ? [] : bobotFinalTersimpan;

            const terkunci = await cekTerkunci(periode.id_periode);

            let previewFUCOM = null;
            const belumFinal = bobotFinalTersimpan.length === 0 || !dfcKonsisten;
            if (belumFinal && !pemetaanLegacyPhi && respondenList.length === 1) {
                const data = dataResponden[respondenList[0]];
                if (data.length === kriteriaList.length - 1) {
                    previewFUCOM = buatPratinjau(periode.id_periode, respondenList[0], data);
                }
            }

            res.render('operator/fucom', {
                user: req.session.user,
                activePage: 'fucom',
                pageTitle: 'Perhitungan FUCOM',
                kriteriaList,
                respondenList,
                dataResponden,
                bobotFinal,
                dfcKonsisten,
                pemetaanLegacyPhi,
                previewFUCOM,
                pilihanPhi: PILIHAN_PHI,
                labelPhiTerdekat,
                nilaiPhiTerdekat,
                namaResponden,
                error: req.query.error || null,
                success: req.query.success || null,
                terkunci
            });
        } catch (error) {
            console.error(error);
            res.status(500).send('Terjadi kesalahan mengambil data FUCOM.');
        }
    },

    async saveInput(req, res) {
        try {
            const periode = await periodeModel.getActivePeriode();
            if (!periode) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Belum ada periode seleksi aktif.'));
            }
            if (!isPeriodeSudahMulai(periode)) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(pesanBelumMulai(periode)));
            }
            if (await cekTerkunci(periode.id_periode)) {
                return res.redirect('/operator/fucom?error=Pembobotan terkunci karena sudah ada siswa yang ditetapkan Lulus.');
            }

            const kriteriaList = await fucomModel.getKriteria(periode.id_periode);
            const parsed = parseDanValidasiPayload(req.body, kriteriaList);
            if (parsed.errorMsg) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(parsed.errorMsg));
            }

            const namaResponden = await ambilNamaResponden(req);
            if (!namaResponden) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Nama pada profil akun Anda kosong. Isi dulu nama lengkap di menu Profil.'));
            }

            let hasil;
            try {
                hasil = await fucomModel.simpanResponden(
                    periode.id_periode,
                    namaResponden,
                    parsed.dataPerbandingan,
                    DFC_THRESHOLD
                );
            } catch (err) {
                if (err && err.code === 'ER_DUP_ENTRY') {
                    return res.redirect('/operator/fucom?error=' + encodeURIComponent(PESAN_TOLAK.sudah_ada));
                }
                throw err;
            }

            if (!hasil.ok) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(PESAN_TOLAK[hasil.alasan] || 'Data tidak dapat disimpan.'));
            }

            await userModel.logActivity(
                req.session.user.id_user,
                `Menyimpan data perbandingan kriteria FUCOM (responden: ${namaResponden})`
            );

            res.redirect('/operator/fucom?success=Data responden berhasil disimpan. Klik Hitung Bobot FUCOM untuk melanjutkan.');
        } catch (error) {
            console.error(error);
            res.redirect('/operator/fucom?error=Terjadi kesalahan sistem.');
        }
    },

    async editInput(req, res) {
        try {
            const periode = await periodeModel.getActivePeriode();
            if (!periode) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Belum ada periode seleksi aktif.'));
            }
            if (!isPeriodeSudahMulai(periode)) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(pesanBelumMulai(periode)));
            }
            if (await cekTerkunci(periode.id_periode)) {
                return res.redirect('/operator/fucom?error=Pembobotan terkunci karena sudah ada siswa yang ditetapkan Lulus.');
            }

            const respondenSaatIni = await fucomModel.getRespondenList(periode.id_periode);
            if (respondenSaatIni.length === 0) {
                return res.redirect('/operator/fucom?error=Data responden yang ingin diedit tidak ditemukan.');
            }
            const namaLama = respondenSaatIni[0];

            const kriteriaList = await fucomModel.getKriteria(periode.id_periode);
            const parsed = parseDanValidasiPayload(req.body, kriteriaList);
            if (parsed.errorMsg) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(parsed.errorMsg));
            }

            const namaBaru = await ambilNamaResponden(req);
            if (!namaBaru) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Nama pada profil akun Anda kosong. Isi dulu nama lengkap di menu Profil.'));
            }

            const dataSaatIni = await fucomModel.getPerbandinganByResponden(periode.id_periode, namaLama);
            const izinkanPerbaikanLegacy = dataPhiLama(dataSaatIni);
            const hasil = await fucomModel.gantiResponden(
                periode.id_periode,
                namaBaru,
                parsed.dataPerbandingan,
                DFC_THRESHOLD,
                izinkanPerbaikanLegacy
            );

            if (!hasil.ok) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(PESAN_TOLAK[hasil.alasan] || 'Data tidak dapat diubah.'));
            }

            await userModel.logActivity(
                req.session.user.id_user,
                `Mengedit data perbandingan kriteria FUCOM (responden: ${namaLama} -> ${namaBaru})`
            );

            res.redirect('/operator/fucom?success=Data responden berhasil diperbarui. Klik Hitung Bobot FUCOM untuk melanjutkan.');
        } catch (error) {
            console.error(error);
            res.redirect('/operator/fucom?error=Terjadi kesalahan sistem.');
        }
    },

    async hapusResponden(req, res) {
        try {
            const periode = await periodeModel.getActivePeriode();
            if (!periode) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Belum ada periode seleksi aktif.'));
            }
            if (await cekTerkunci(periode.id_periode)) {
                return res.redirect('/operator/fucom?error=Pembobotan terkunci karena sudah ada siswa yang ditetapkan Lulus.');
            }

            const respondenSaatIni = await fucomModel.getRespondenList(periode.id_periode);
            const namaDihapus = respondenSaatIni[0] || '(tidak ada)';

            const hasil = await fucomModel.hapusResponden(periode.id_periode, DFC_THRESHOLD);

            if (!hasil.ok) {
                const pesanHapus = hasil.alasan === 'final'
                    ? 'Bobot kriteria sudah dihitung dan konsisten. Data responden tidak dapat dihapus lagi.'
                    : PESAN_TOLAK[hasil.alasan];
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(pesanHapus));
            }

            await userModel.logActivity(
                req.session.user.id_user,
                `Menghapus data responden FUCOM: ${namaDihapus}`
            );

            res.redirect('/operator/fucom?success=Data responden berhasil dihapus. Silakan input ulang data untuk menghitung kembali.');
        } catch (error) {
            console.error(error);
            res.redirect('/operator/fucom?error=Terjadi kesalahan sistem.');
        }
    },

    async hitungBobot(req, res) {
        try {
            const periode = await periodeModel.getActivePeriode();
            if (!periode) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Belum ada periode seleksi aktif.'));
            }
            if (await cekTerkunci(periode.id_periode)) {
                return res.redirect('/operator/fucom?error=Pembobotan terkunci karena sudah ada siswa yang ditetapkan Lulus.');
            }

            if (req.body && req.body.id_kriteria_urutan) {
                const kriteriaList = await fucomModel.getKriteria(periode.id_periode);
                const parsed = parseDanValidasiPayload(req.body, kriteriaList);
                if (parsed.errorMsg) {
                    return res.redirect('/operator/fucom?error=' + encodeURIComponent(parsed.errorMsg));
                }
                const nama = await ambilNamaResponden(req);
                if (!nama) {
                    return res.redirect('/operator/fucom?error=' + encodeURIComponent('Nama pada profil akun Anda kosong. Isi dulu nama lengkap di menu Profil.'));
                }
                const respondenSekarang = await fucomModel.getRespondenList(periode.id_periode);
                let izinkanPerbaikanLegacy = false;
                if (respondenSekarang.length) {
                    const dataLama = await fucomModel.getPerbandinganByResponden(periode.id_periode, respondenSekarang[0]);
                    izinkanPerbaikanLegacy = dataPhiLama(dataLama);
                }
                const simpan = respondenSekarang.length
                    ? await fucomModel.gantiResponden(periode.id_periode, nama, parsed.dataPerbandingan, DFC_THRESHOLD, izinkanPerbaikanLegacy)
                    : await fucomModel.simpanResponden(periode.id_periode, nama, parsed.dataPerbandingan, DFC_THRESHOLD);
                if (!simpan.ok) {
                    return res.redirect('/operator/fucom?error=' + encodeURIComponent(PESAN_TOLAK[simpan.alasan] || 'Urutan kriteria tidak dapat disimpan.'));
                }
                await userModel.logActivity(
                    req.session.user.id_user,
                    `Mengurutkan kriteria dan menghitung bobot FUCOM (responden: ${nama})`
                );
            }

            const respondenList = await fucomModel.getRespondenList(periode.id_periode);
            if (respondenList.length < 1) {
                return res.redirect(`/operator/fucom?error=Data perbandingan kriteria belum diisi. Silakan input data responden terlebih dahulu.`);
            }

            const bobotTersimpan = await fucomModel.getBobotFinal(periode.id_periode);
            if (bobotTersimpan.length > 0 && parseFloat(bobotTersimpan[0].nilai_dfc) < DFC_THRESHOLD) {
                return res.redirect('/operator/fucom?error=Bobot kriteria sudah final dan konsisten.');
            }

            const namaResponden = respondenList[0];
            const perbandinganData = await fucomModel.getPerbandinganByResponden(
                periode.id_periode,
                namaResponden
            );
            if (dataPhiLama(perbandinganData)) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Data lama belum memakai skala dropdown. Pilih ulang tingkat kepentingan setiap pasangan.'));
            }

            const pratinjau = buatPratinjau(periode.id_periode, namaResponden, perbandinganData);

            if (!pratinjau.lolosDfc || !pratinjau.lolosBatasBobot) {
                const alasan = [];
                if (!pratinjau.lolosDfc) alasan.push(`DFC ${Number(pratinjau.dfc).toFixed(3).replace('.', ',')} belum memenuhi batas < 0,025`);
                if (!pratinjau.lolosBatasBobot) alasan.push('bobot di bawah 3%: ' + pratinjau.bobot
                    .filter(function (item) { return Number(item.bobot) < BATAS_BOBOT_MINIMUM - 1e-9; })
                    .map(function (item) { return `${item.nama_kriteria} (${(item.bobot * 100).toFixed(2).replace('.', ',')}%)`; })
                    .join(', '));
                return res.redirect('/operator/fucom?error=' + encodeURIComponent(
                    alasan.join('. ') + '. Bobot belum dikunci. Perbaiki pilihan perbandingan, lalu hitung ulang.'
                ));
            }

            res.redirect('/operator/fucom?success=Pratinjau bobot siap ditinjau. Periksa persentase dan DFC, lalu finalisasi jika sudah sesuai.');
        } catch (error) {
            console.error(error);
            res.redirect('/operator/fucom?error=' + encodeURIComponent('Terjadi kesalahan dalam perhitungan: ' + error.message));
        }
    },

    async finalisasiBobot(req, res) {
        try {
            const periode = await periodeModel.getActivePeriode();
            if (!periode) return res.redirect('/operator/fucom?error=' + encodeURIComponent('Belum ada periode seleksi aktif.'));
            if (await cekTerkunci(periode.id_periode)) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Pembobotan terkunci karena sudah ada siswa yang ditetapkan Lulus.'));
            }

            const respondenList = await fucomModel.getRespondenList(periode.id_periode);
            if (respondenList.length !== 1) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Data perbandingan kriteria belum diisi.'));
            }
            const data = await fucomModel.getPerbandinganByResponden(periode.id_periode, respondenList[0]);
            const kriteriaList = await fucomModel.getKriteria(periode.id_periode);
            if (data.length !== kriteriaList.length - 1 || dataPhiLama(data)) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Data perbandingan tidak sesuai. Pilih ulang lalu hitung ulang.'));
            }

            const preview = buatPratinjau(periode.id_periode, respondenList[0], data);
            if (req.body.sidik_jari !== preview.sidikJari) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Data perbandingan berubah. Tinjau pratinjau terbaru sebelum finalisasi.'));
            }
            if (!preview.lolosDfc || !preview.lolosBatasBobot) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Pratinjau belum memenuhi syarat DFC dan batas bobot minimum 3%.'));
            }

            const tersimpan = await fucomModel.saveBobotFinal(
                periode.id_periode,
                preview.bobot,
                preview.dfc,
                preview.sidikJari
            );
            if (!tersimpan) {
                return res.redirect('/operator/fucom?error=' + encodeURIComponent('Data perbandingan berubah setelah pratinjau dibuat. Hitung ulang sebelum finalisasi.'));
            }

            await userModel.logActivity(
                req.session.user.id_user,
                `Finalisasi bobot FUCOM (responden: ${preview.namaResponden}, DFC: ${preview.dfc})`
            );
            return res.redirect('/operator/fucom?success=Bobot FUCOM berhasil difinalisasi.');
        } catch (error) {
            console.error(error);
            return res.redirect('/operator/fucom?error=' + encodeURIComponent('Terjadi kesalahan saat finalisasi bobot FUCOM.'));
        }
    }
};

module.exports = fucomController;