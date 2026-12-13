# Rencana Pengujian Penerimaan SPK Kelas Digital

Dokumen ini melengkapi `LAPORAN-PENGUJIAN.md`. Kasus di bawah menjadi pekerjaan lanjutan sebelum penilaian rilis. Jalankan hanya pada staging terisolasi memakai data sintetis.

## Kasus black-box lanjutan

| ID | Area | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| BB-01 | Login | Kredensial valid setiap role | Sesi baru dan diarahkan ke halaman sesuai role |
| BB-02 | Login | Username/NISN tidak ada, password salah, field kosong | Ditolak, tidak membocorkan keberadaan akun |
| BB-03 | Rate limit | Ulangi login/reset sampai ambang | Respons dibatasi dan pulih sesuai jendela |
| BB-04 | Role | Akses semua route dengan role lain | 403/redirect; tidak ada perubahan data |
| BB-05 | Sesi | Idle timeout, absolut timeout, logout | Sesi berakhir dengan benar tanpa silang akun |
| BB-06 | CSRF | POST/PUT/PATCH/DELETE tanpa token, token salah, token benar | Token salah ditolak; token benar memproses satu kali |
| BB-07 | Reset | Email terdaftar/tidak terdaftar | Respons publik sama; hanya akun pemilik dapat masuk |
| BB-08 | Reset | Kode sementara tetap dipakai sampai password baru berhasil disimpan; kirim reset baru sebelum perubahan | Kode lama cocok sebelum password diganti; permintaan reset terbaru mengganti kode sebelumnya; setelah password baru tersimpan, kode lama ditolak |
| BB-09 | Password | Kosong, terlalu pendek, tidak cocok, batas panjang, karakter Unicode | Validasi konsisten dan hash berubah hanya pada input sah |
| BB-10 | Periode | Tanggal terbalik, tahun sama, periode bertumpuk, periode aktif | Validasi dan aturan aktivasi konsisten |
| BB-11 | Impor siswa | Template valid, header hilang, baris kosong, duplikat NISN, file salah | Ringkasan baris benar; tidak ada data parsial yang tak disengaja |
| BB-12 | Impor file | XLS/XLSX dengan signature benar, signature palsu, oversized | Format valid diterima; berkas palsu/terlalu besar ditolak dan dibersihkan |
| BB-13 | Data siswa | Buat/ubah/hapus, karakter HTML, string panjang | Validasi server dan output aman; foreign key konsisten |
| BB-14 | Minat | Berminat, menolak, konfirmasi, submit ulang | Status sesuai alur dan perubahan setelah finalisasi ditolak |
| BB-15 | Nilai | Minimum, maksimum, kosong, nonangka, di luar batas | Nilai sah tersimpan dan kelengkapan akurat |
| BB-16 | FUCOM | Matriks lengkap/tidak lengkap, nilai ekstrem, edit/hapus responden | Bobot ternormalisasi dan data turunan konsisten |
| BB-17 | WASPAS | Benefit, cost, seri, nilai hilang, kuota, data kosong | Ranking dan status cocok dengan perhitungan independen |
| BB-18 | Finalisasi | Finalisasi dan percobaan mutasi sesudahnya | Perubahan diblokir sesuai kebijakan; status tidak parsial |
| BB-19 | Foto | PNG/JPEG valid, signature palsu, ekstensi ganda, ukuran lebih batas | File sesuai diterima; file palsu ditolak; file lama tetap konsisten |
| BB-20 | Laporan | PDF singkat/panjang, Unicode, data lintas periode | PDF terbuka dan isi/otorisasi sesuai periode |
| BB-21 | Database | Putus koneksi saat operasi multi-tabel | Tidak ada commit parsial; pesan UI aman dan detail di log |
| BB-22 | Email | SMTP gagal sebelum/sesudah operasi reset | Alur pemulihan aman, kode dan kata sandi tidak tersinkron salah |
| BB-23 | XSS | Nama/status berisi markup dan karakter kutip | Konten ditampilkan sebagai teks; tidak ada eksekusi script |
| BB-24 | Privasi | Periksa HTML, log, cookie, sumber script, ekspor | Tidak ada hash, secret, kode reset, atau data tak berwenang terekspos |

## Rencana NFR

| Area | Target staging awal | Catatan |
|---|---|---|
| Halaman baca | p95 < 2 detik pada 50 pengguna serentak | Uji dashboard/daftar, campuran data sintetis |
| Operasi tulis | p95 < 3 detik pada 20 pengguna | Pisahkan dari impor dan ekspor |
| Impor | 1.000 baris < 30 detik | Ulang tiga kali; cek jumlah dan duplikasi |
| Ranking | 1.000 siswa × 20 kriteria < 5 detik | Pisahkan benchmark fungsi dan endpoint DB |
| Stabilitas | 5xx < 1%, tanpa restart, memori stabil | Soak 30 menit; ukur CPU/RSS/pool |
| Sesi | Cookie HttpOnly, Secure di HTTPS, SameSite; ID berubah saat login | Periksa browser dan header |
| Akses | Matriks role-route lengkap; request state dilindungi CSRF | Uji tiap route sensitif |
| Aksesibilitas | Navigasi keyboard, label, fokus, kontras | Audit manual + axe |

## Profil stress yang direncanakan

Jalankan di staging lokal/khusus, bukan layanan produksi:

1. Siapkan 1.000 siswa, 20 kriteria, tiga periode, dan semua role sintetis.
2. Warm-up dua menit pada 10 VU, tahan 50 VU sepuluh menit, naikkan 100 VU lima menit.
3. Campur 70% baca dashboard/daftar, 20% detail, 10% tulis aman/idempoten. Uji impor dan ranking secara terpisah.
4. Soak 30 menit pada beban normal dan catat p50/p95/p99, error, CPU/RAM, koneksi DB, antrean, dan log.
5. Hentikan jika 5xx > 5% selama semenit, CPU > 90% dua menit, atau pool DB habis. Periksa konsistensi DB setelah skenario.

Profil yang telah dijalankan pada edisi ini: 300 GET `/login` baseline; 1.800 dashboard tiga role pada concurrency 30; 4.000 dashboard pada concurrency 80; dan soak dashboard 90 detik pada concurrency 15. Tidak ada request gagal, tetapi p95 profil concurrency 80 mencapai 2,60 detik. Pengukuran ini satu host dan belum mencakup operasi tulis, impor/ranking besar, pemantauan CPU/RAM jangka panjang, atau soak 30 menit.

## Kondisi penghentian dan pencatatan

Catat commit, versi Node/MySQL, konfigurasi redacted, seed, waktu, jumlah VU, status HTTP, latency persentil, penggunaan resource, dan hasil pemeriksaan DB. Jangan simpan password, secret, email nyata, atau dump siswa pada laporan. Hentikan pengujian jika menyentuh database non-staging atau endpoint eksternal.
