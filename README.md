# SPK Kelas Digital

Aplikasi web untuk mengelola seleksi Kelas Digital berbasis data periode, kriteria, FUCOM, dan WASPAS.

## Mulai di komputer lokal

Prasyarat: Node.js 20 atau lebih baru, npm, dan MySQL 8.0. Aplikasi membaca konfigurasi dari `.env` dan memakai database MySQL yang sudah berisi skema.

Dependensi SheetJS `xlsx` dipatok ke tarball resmi versi 0.20.3 karena paket `xlsx` di registry npm tertinggal pada 0.18.5. `npm ci` memerlukan akses ke `cdn.sheetjs.com` selain registry npm.

1. Pasang dependensi dari lockfile:

   ```powershell
   npm ci
   ```

2. Buat konfigurasi lokal dari contoh, lalu isi password database, email, dan secret sesi sendiri:

   ```powershell
   Copy-Item .env.example .env
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Jalankan perintah pertama dua kali dengan hasil berbeda: satu untuk `SESSION_SECRET` dan satu untuk `KARTU_SECRET`. Gunakan hasil perintah kedua untuk `KARTU_KEY`. Jangan memakai secret yang sama dan jangan commit `.env`.

3. Buat database kosong. Impor `database/schema.sql` ke database tersebut memakai akun administrasi MySQL. Jangan impor ke database berisi data tanpa backup dan rencana migrasi.

4. Jalankan aplikasi dan buka `http://localhost:3000`:

   ```powershell
   npm start
   ```

Untuk menghentikan aplikasi lokal, tekan `Ctrl+C` di jendela yang menjalankan server.

## Perintah kerja

```powershell
npm test
node --check app.js
```

Runner staging di `scripts/` memakai database khusus di port 3307 dan akun sintetis. Jangan arahkan runner atau seed ke database sekolah. Lihat [dokumentasi teknis](docs/DOKUMENTASI-TEKNIS.md), [buku panduan](docs/BUKU-PANDUAN-SPK-KELAS-DIGITAL.md), [audit CSS](docs/AUDIT-CSS.md), dan [laporan pengujian](docs/LAPORAN-PENGUJIAN.md).

## Isi repo

- `app.js`, `routes/`, `controllers/`, `middlewares/`, `models/`, `services/`, `utils/`: aplikasi.
- `views/`, `public/`: halaman EJS, stylesheet, skrip browser, dan aset.
- `database/schema.sql`: definisi 11 tabel dasar tanpa baris data; tabel sesi dibuat aplikasi saat startup.
- `tests/`: unit test dan uji helper/middleware.
- `scripts/`: skrip teknis, staging sintetis, dan generator dokumentasi.
- `docs/`: dokumentasi teknis, rencana dan laporan uji, buku sumber.
- `artifacts/`: PDF buku dan paket laporan yang dihasilkan.

## Push perubahan ke GitHub

Jalankan dari branch yang memang akan dikirim. Periksa file sebelum staging; jangan memakai `git clean -fdx` karena perintah itu menghapus semua file lokal yang tidak dilacak, termasuk konfigurasi/artefak yang mungkin masih diperlukan.

```powershell
git status --short
git diff --check
git add -A
git diff --cached --stat
git diff --cached --name-only
git commit -m "Improve security, tests, and project documentation"
git push origin HEAD
```

Jika daftar staging memuat file pribadi, `.env`, log, data staging, atau file yang tidak ingin dipublikasikan, keluarkan file itu dari staging sebelum commit. Laporan dan buku panduan dalam repo ini sengaja disertakan; salinan yang diminta ke folder `D:\Tugas Akhir` tetap terpisah dari Git.

Sebelum push, tinjau juga riwayat dengan `git log --all --oneline -- .env`. `.gitignore` hanya mencegah penambahan baru; ia tidak menghapus file rahasia dari commit lama. Jika `.env` pernah dipush, rotasi rahasianya. Menghapusnya dari riwayat Git memerlukan penulisan ulang riwayat dan koordinasi dengan semua pengguna remote.

Di PowerShell, untuk mengeluarkan satu file yang tidak ingin dikirim setelah `git add -A`, gunakan `git restore --staged -- "path/ke/file"`. Perintah tersebut hanya mengeluarkan file dari commit berikutnya dan tidak menghapus file lokal.
