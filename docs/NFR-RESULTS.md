# Hasil Pengujian NFR dan Dependensi

**Tanggal:** 13 Desember 2026  
**Lingkungan:** staging lokal terisolasi pada aplikasi `127.0.0.1:3100` dan MySQL `127.0.0.1:3307`; semua akun dan data siswa sintetis.  
**Versi runtime:** Node.js 24.1.0, MySQL 8.0.40.  
**Catatan:** hasil satu komputer pengembangan; angka ini bukan jaminan kapasitas produksi.

## Kinerja, beban, dan stabilitas

| Profil | Endpoint | Request | Serentak | Error | Durasi | Throughput | p50 | p95 | p99 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Baseline baca | `GET /login` | 300 | 1 | 0 | 1,97 dtk | 152,57 req/dtk | 6,36 ms | 7,77 ms | 10,71 ms |
| Beban campuran | Dashboard admin/operator/kepsek | 1.800 | 30 | 0 | 31,78 dtk | 56,65 req/dtk | 402,91 ms | 1.012,56 ms | 1.045,58 ms |
| Puncak stress | Dashboard admin/operator/kepsek | 4.000 | 80 | 0 | 68,70 dtk | 58,23 req/dtk | 1.046,64 ms | 2.604,64 ms | 2.729,25 ms |
| Soak | Dashboard admin/operator/kepsek | 5.847 | 15 selama 90 dtk | 0 | 90,22 dtk | 64,81 req/dtk | 62,74 ms | 200,16 ms | 218,22 ms |

Target awal untuk halaman baca adalah p95 di bawah 2 detik pada beban normal. Profil beban campuran 30 pengguna memenuhi target tersebut. Pada profil puncak 80 pengguna, tidak ada request gagal, tetapi p95 mencapai 2,60 detik; kinerja melambat dan target 2 detik tidak tercapai pada tingkat tekanan ini. Soak 90 detik tidak menemukan error HTTP; ini belum menggantikan soak 30 menit atau uji kapasitas produksi.

Pengukuran awal terpisah juga menyelesaikan 1.500 `GET /login` pada concurrency 40 tanpa error. Angka lengkap tersimpan di `artifacts/Pengujian/stress-results.json`.

## Pemeriksaan keamanan respons

- Cookie sesi pada HTTP staging memiliki `HttpOnly` dan `SameSite=Lax`; atribut `Secure` memang tidak aktif pada HTTP lokal dan perlu diverifikasi di HTTPS deployment.
- Header `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, dan `Permissions-Policy` hadir; `X-Powered-By` tidak dikirim.
- Login state-changing tanpa token CSRF mendapat 403.
- Route tak dikenal tanpa sesi mengarah ke `/login` tanpa error server.
- Tidak ada browser scan, accessibility tree, pemeriksaan keyboard/kontras, atau pengujian multi-browser dalam lingkungan ini.

## Workbook dan batas upload

- Template `/operator/siswa/template` dan `/operator/nilai/template` berhasil diunduh dan dibuka kembali dengan ExcelJS. Jumlah baris/kolom masing-masing 501×7 dan 201×5.
- SheetJS 0.20.3 lulus round-trip fixture sintetis untuk `.xlsx` dan `.xls`, termasuk NISN string dengan nol di depan.
- Multer diperbarui ke 2.5.0; batas jumlah file, field, part, kedalaman nama field, index array, dan ukuran ditetapkan pada parser upload.
- Black-box menolak signature palsu untuk Excel dan foto. Pengujian ini tidak mencakup seluruh variasi workbook berbahaya, abort upload jaringan pada soak, atau sanitasi/re-encode foto.

## Audit dependensi

`npm audit` setelah perbaikan kompatibel melaporkan **0 Critical, 2 High, 6 Moderate**. Temuan yang tersisa berasal dari `exceljs@4.4.0` dan dependensi transitifnya (`unzipper`, `archiver`, `glob`, `uuid`, serta paket terkait). ExcelJS saat ini dipakai di `utils/templateGenerator.js` untuk membuat template, bukan untuk membaca workbook yang diunggah. `npm audit fix --force` tidak digunakan karena npm menawarkan pergantian major yang berpotensi mengubah generator template. JSON audit penuh ada di `artifacts/Pengujian/npm-audit.json`.

Versi pembaca unggahan `xlsx` di registry npm adalah 0.18.5 dan memiliki advisori High untuk prototype pollution ketika membaca file khusus serta ReDoS. Dependensi aplikasi sudah diganti ke tarball resmi SheetJS 0.20.3, yang berada di atas versi perbaikan advisori; `npm ci` memerlukan akses ke CDN resmi. Multer 2.5.0 dipakai untuk melampaui rentang terdampak advisori DoS multipart terkini. Lihat [advisori SheetJS prototype pollution](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6), [advisori SheetJS ReDoS](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9), [advisori Multer upload DoS](https://github.com/advisories/GHSA-q7qp-rjg7-q26m), dan [panduan instalasi resmi SheetJS](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/).

Nodemailer diperbarui ke 10.6.6. Audit setelahnya tetap perlu diulang pada jaringan registry yang tersedia saat rilis, karena daftar advisori berubah dari waktu ke waktu.

## Batas yang belum diuji

- SMTP nyata, HTTPS/reverse proxy sekolah, deployment, multi-instance, dan backup/restore database.
- Impor valid end-to-end dengan seluruh kombinasi data dan seluruh transaksi bisnis; round-trip parser dan unduhan template telah diuji terpisah.
- Stress operasi tulis, impor besar, perhitungan WASPAS berskala besar, ekspor PDF besar, penggunaan memori/CPU jangka panjang, dan soak 30 menit.
- Aksesibilitas dan visual regression pada browser/perangkat nyata.

Jalankan stress hanya pada staging berisi data sintetis. Angka staging lokal tidak membuktikan kesiapan produksi.
