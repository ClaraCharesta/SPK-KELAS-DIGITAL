# Dokumentasi Teknis SPK Kelas Digital

Versi dokumentasi: 1 · 13 Desember 2026

## 1. Tujuan dan batas sistem

Aplikasi Node.js menggunakan Express 5, EJS, MySQL, dan session middleware. Aplikasi melayani empat peran: admin, operator, kepala sekolah, dan siswa. Modul utama adalah manajemen periode, akun staf, data siswa, minat, nilai, FUCOM, WASPAS, laporan PDF, log aktivitas, profil, dan pengingat email.

Hasil SPK adalah dukungan keputusan. Validitas keputusan tetap bergantung pada instrumen, sumber nilai, bobot, dan persetujuan pihak sekolah.

## 2. Struktur proyek

| Path | Fungsi |
|---|---|
| `app.js` | Membuat Express app, middleware keamanan, sesi, CSRF, sinkronisasi periode, route, dan scheduler |
| `routes/` | Pemetaan URL serta middleware login/role |
| `controllers/` | Mengatur validasi request, pemanggilan model, pesan dan render/redirect |
| `models/` | Query MySQL dan operasi transaksi |
| `middlewares/` | Otorisasi, sesi, upload, CSRF, rate limit, kunci finalisasi |
| `views/` | Template halaman EJS, form, menu dan alur peran |
| `public/css/` | CSS global, CSS per halaman, dan kelas utilitas tampilan bersama |
| `public/js/` | Interaksi browser yang dipakai lebih dari satu halaman |
| `utils/` | Kalkulator, password, email, PDF, sanitasi JSON dan helper |
| `services/` | Pekerjaan terjadwal dan proses layanan |
| `database/schema.sql` | DDL 11 tabel inti; tidak menyertakan data sekolah |
| `tests/` | Pengujian Node bawaan untuk kalkulator dan middleware/helper |
| `scripts/` | Runner staging sintetis, audit, ekspor skema lokal, dan generator PDF |

## 3. Route dan peran

Semua POST/PUT/PATCH/DELETE dilindungi CSRF global. Untuk multipart, token diverifikasi setelah Multer membaca field form dan sebelum controller menyimpan/mengeksekusi tindakan.

| Route | Method | Peran | Kegunaan |
|---|---|---|---|
| `/login` | GET/POST | Publik | Form login staf atau siswa; login sukses mengganti session ID |
| `/logout` | POST | Semua sesi | Mengakhiri sesi dengan token CSRF |
| `/forgot-password` | GET/POST | Publik | Minta kode akses acak melalui email untuk akun staf aktif |
| `/dashboard` | GET | Staf | Mengarahkan tiap role ke dashboard yang sesuai |
| `/admin/dashboard` | GET | Admin | Ringkasan admin |
| `/admin/akun-admin` | GET | Admin | Daftar dan pengelolaan akun staf |
| `/admin/periode` | GET/POST turunannya | Admin | Buat, ubah, tutup, hapus periode dan kuota |
| `/admin/kriteria` | GET/POST turunannya | Admin | Kelola kriteria; dikunci setelah hasil final |
| `/admin/log`, `/admin/riwayat` | GET | Admin | Aktivitas dan arsip seleksi |
| `/operator/dashboard` | GET | Operator | Progres dan tindakan seleksi |
| `/operator/siswa` | GET/POST turunannya | Operator | Siswa, minat, impor, hapus satu/massal |
| `/operator/nilai` | GET/POST turunannya | Operator | Daftar nilai, template/impor, input nilai per siswa |
| `/operator/fucom` | GET/POST turunannya | Operator | Input perbandingan, responden, hitung dan simpan bobot |
| `/operator/waspas` | GET/POST turunannya | Operator | Hitung, hapus hasil sementara, finalisasi |
| `/operator/laporan` | GET | Operator | Laporan dan unduh PDF |
| `/kepsek/dashboard` | GET | Kepala sekolah | Ringkasan hasil seleksi |
| `/kepsek/laporan` | GET | Kepala sekolah | Baca/unduh laporan |
| `/kepsek/ranking` | GET | Kepala sekolah | Peringkat dan detail siswa |
| `/akun-siswa/generate` | POST | Admin/operator | Buat akun siswa |
| `/akun-siswa/kartu`, `/:id/kartu` | GET | Admin/operator | Cetak kartu akun sesuai aturan periode |
| `/akun-siswa/:id_siswa/reset-password` | POST | Admin/operator | Reset kredensial siswa dan wajib ganti password siswa |
| `/profile` | GET/POST turunannya | Semua staf | Profil, nama, password, foto |
| `/siswa` | GET/POST turunannya | Siswa | Status seleksi, minat, form, tolak, ganti password |
| `/ganti-password-wajib` | POST | Staf yang wajib ganti | Simpan password baru sebelum akses halaman lain |

Daftar route lengkap yang menjadi acuan implementasi ada pada `routes/*.js`; tabel ini ringkasan navigasi teknis.

## 4. Alur autentikasi dan reset password

### 4.1 Login staf

1. Server mencari user aktif berdasarkan username.
2. bcrypt membandingkan password dengan hash yang tersimpan.
3. Setelah cocok, session ID diregenerasi dan data user/role disimpan ke sesi.
4. Login dicatat, lalu `/dashboard` mengarahkan role ke dashboard masing-masing.

### 4.2 Login siswa

Jika username tidak ditemukan di tabel staf, sistem mencari akun siswa berdasarkan NISN. Siswa aktif mendapat session terpisah. Middleware portal siswa membatasi akun yang nonaktif dan akun yang harus mengganti password awal/reset.

### 4.3 Reset password staf melalui email

1. Pengguna mengirim email pada `/forgot-password`.
2. Untuk alamat akun staf aktif, server membuat 18 byte acak kriptografis dan menyandikannya sebagai 24 karakter URL-safe.
3. Hash bcrypt menggantikan hash password lama dan `wajib_ganti_password` diatur aktif.
4. Kode dikirim via email. Respons publik tetap sama untuk email terdaftar/tidak terdaftar.
5. Pengguna login memakai username dan kode. Flag `wajib_ganti_password` dibawa ke sesi.
6. Middleware membatasi akses staf ke dashboard, route ganti password, logout, dan ping sesi. Overlay memaksa password baru minimal enam karakter dan konfirmasi yang cocok.
7. Setelah password baru berhasil di-hash, flag dimatikan. Karena hash akun telah berubah, kode lama tidak bisa digunakan lagi.

Kebijakan pemilik aplikasi: kode tidak dibatasi umur kalender dan berlaku sampai password baru disimpan. Pengiriman reset baru mengganti password sementara sebelumnya. Karena kode adalah kredensial yang dikirim lewat email, mailbox harus dijaga dan pesan reset yang tidak diminta perlu dilaporkan.

Reset melalui menu admin akun staf menggunakan flag yang sama. Reset akun siswa mempunyai flag dan halaman wajib-ganti tersendiri pada alur siswa; fitur lupa password email tidak mencari record siswa.

### 4.4 Ketentuan password saat ini

Password wajib baru saat flag reset aktif, panjang minimum server 6 karakter, konfirmasi harus sama. Hash memakai bcrypt. Aturan panjang minimum ini adalah perilaku aktual dan dapat diperketat pada perubahan tersendiri setelah kebijakan sekolah disepakati.

## 5. Model data

Skema dasar dalam `database/schema.sql` berisi DDL saja. Tabel sesi `app_sessions` dibuat otomatis oleh `MySQLSessionStore` bila belum tersedia.

| Tabel | Data utama | Relasi/kegunaan |
|---|---|---|
| `users` | User staf, role, hash password, status, reset wajib | Akun admin/operator/kepsek |
| `periode_seleksi` | Tahun ajaran, tanggal, kuota, status/final | Induk konteks seleksi |
| `siswa` | Identitas siswa, NISN, periode, status penerimaan | Satu alternatif per seleksi |
| `akun_siswa` | Login siswa, status aktif/minat, password awal terenkripsi | Satu akun siswa terkait record siswa |
| `kriteria` | Nama, jenis benefit/cost, periode | Atribut penilaian |
| `nilai_siswa` | Nilai mentah siswa per kriteria | Input untuk WASPAS |
| `perbandingan_fucom` | Preferensi berpasangan dan responden | Input pembobotan FUCOM |
| `bobot_kriteria` | Bobot hasil per kriteria/periode | Dipakai saat hitung WASPAS |
| `hasil_waspas` | Skor/peringkat/status seleksi | Hasil perhitungan per siswa/periode |
| `log_aktivitas` | User, role dan aktivitas tercatat | Audit tindakan staf |
| `pengingat_periode` | Klaim pengiriman per periode/penerima/tanggal | Mencegah pengingat harian ganda |
| `app_sessions` | ID sesi, expiry, JSON sesi | Penyimpanan sesi persisten di MySQL |

Skema lokal yang digunakan untuk staging diekspor tanpa membaca baris data; nomor AUTO_INCREMENT juga dibuang pada skema yang disimpan di repo. Lakukan backup sebelum perubahan struktur dan gunakan migration terkontrol untuk versi produksi.

## 6. Rumus dan batas bisnis

- FUCOM menerima perbandingan positif lebih dari 0 sampai 9, hingga dua desimal; bobot disimpan per periode/kriteria.
- Kriteria benefit dan cost harus diklasifikasikan sesuai definisi indikator resmi.
- WASPAS mengurutkan skor hasil agregasi; kalkulator menguji benefit, cost, seri, nilai yang hilang, kuota, dan input kosong.
- Operator perlu memeriksa kesiapan/kelengkapan, kelompok seri yang memotong batas kuota, periode, dan data sumber sebelum finalisasi.
- Finalisasi mengunci perubahan pada data yang dikaitkan dengan seleksi final; model melakukan pemeriksaan data mutakhir sebelum menyelesaikan.

Periode baru membuat enam kriteria default dan saat ini model memberi jenis `benefit` ke keenamnya. Operator/admin harus memeriksa dan menyesuaikan jenis benefit/cost berdasarkan definisi indikator yang disetujui sekolah sebelum FUCOM/perhitungan. Detail persamaan metodologi untuk naskah akademik perlu dicocokkan dengan referensi ilmiah yang dipilih mahasiswa dan kalkulator pada versi kode. Dokumentasi teknis ini tidak menggantikan bab metodologi TA.

## 7. Konfigurasi runtime

Gunakan `.env.example` untuk nama variabel. Salin ke `.env` lokal. Isi rahasia hanya di `.env` atau secret manager; `.env` diabaikan Git.

| Variabel | Wajib | Makna |
|---|---:|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Ya | Koneksi MySQL |
| `SESSION_SECRET` | Ya | Minimal 32 karakter; gunakan acak unik |
| `NODE_ENV` | Ya saat deploy | `production` mengaktifkan cookie Secure saat request HTTPS dan HSTS kondisional |
| `PORT` | Tidak | Port HTTP aplikasi, default 3000 |
| `SESSION_COOKIE_NAME` | Tidak | Nama cookie sesi, default `connect.sid` |
| `EMAIL_USER`, `EMAIL_PASS` | Ya untuk email | Akun Gmail dan app password untuk Nodemailer |
| `APP_URL` | Tidak | Alamat aplikasi yang dimasukkan ke email pengingat |
| `KARTU_SECRET` | Sangat disarankan | Secret enkripsi AES untuk password awal kartu siswa; gunakan secret tetap dan terpisah agar rotasi sesi tidak membuat data kartu lama tak terbaca |
| `KARTU_KEY` | Jika modul `utils/kartuCrypto.js` dipakai | Kunci AES-256-GCM dalam format 64 karakter hex |
| `TRUST_PROXY` | Opsional | `true` atau integer jumlah proxy tepercaya; jangan set jika tidak ada reverse proxy |
| `*_IDLE_MENIT`, `*_ABSOLUT_JAM`, `*_PERINGATAN_DETIK` | Tidak | Pengaturan timeout sesi staf/siswa; default tertulis di `.env.example` |
| `DISABLE_SCHEDULED_JOBS` | Hanya uji lokal | `true` mematikan scheduler; jangan set di instance produksi yang ditugaskan mengirim pengingat |

Gunakan `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` untuk membuat kandidat secret sesi dan `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` untuk key 32-byte. Gunakan nilai berbeda pada setiap variable/environment. Jangan mengubah secret enkripsi kartu setelah data terenkripsi dibuat tanpa prosedur decrypt/re-encrypt dan backup.

## 8. Keamanan, sesi, dan upload

- Header: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; HSTS hanya ketika production dan request secure.
- Cookie sesi: HttpOnly, SameSite=Lax, Secure saat production; session ID diganti saat login.
- Sesi staf/siswa memiliki idle timeout dan batas absolut; store menyimpan sesi di MySQL dan membersihkan data kedaluwarsa.
- CSRF memakai token acak per sesi; token dibutuhkan pada metode yang mengubah state, termasuk logout.
- Pembatasan: login per IP 60 request/15 menit, login per username 10 kegagalan/15 menit, lupa password 5/15 menit. Default express-rate-limit menyimpan counter di memori proses; beberapa instance memerlukan store limiter bersama.
- Body JSON/form dibatasi 100 KB.
- Excel: ekstensi `.xls`/`.xlsx`, maksimal 5 MB, nama file acak di `temp_uploads`, signature header diperiksa.
- Foto profil: maksimal 2 MB, ekstensi PNG/JPG/JPEG dan signature header; re-encode image belum dilakukan.
- JSON di script di-escape via `safeJson`; atribut data EJS tetap harus dicetak dengan escaping EJS.
- Reset password mengganti hash akun langsung; kode sementara adalah bearer credential sampai password baru disimpan.

Ini mitigasi aplikasi, bukan pengganti HTTPS, hak DB minimal, patch dependensi, backup, monitoring, dan review keamanan deployment.

## 9. CSS dan istilah “extracted inline CSS”

Inline CSS adalah atribut `style="..."` pada elemen HTML atau blok `<style>` dalam template. Nilai visual statis dipindah dari EJS menjadi aturan CSS. Karena ada beberapa deklarasi identik yang digunakan di beberapa halaman, kelas utilitas `.u-style-<hash>` diletakkan di `public/css/view-style-utilities.css` dan dimuat oleh partial head bersama. Ini menjelaskan nama lama `extracted-inline-styles.css`; file tersebut sudah dirapikan namanya agar fungsinya lebih jelas.

File tersebut bukan stylesheet kosong, cache, atau file yang aman dihapus tanpa penggantian. Kelasnya dipakai oleh template. Lima atribut `style` yang tersisa sengaja berisi nilai dinamis seperti warna grafik/persen dari data render; memindahkannya secara membabi buta ke file statis akan menghilangkan nilai dinamis. Gaya halaman lain ditempatkan di `public/css/view-<halaman>.css`; gaya berulang ada di `layout.css`, `login.css`, `siswa.css`, dan `admin-siswa.css`.

Audit selector statis dapat salah menandai kelas yang dibuat dari nilai database/EJS. Hapus selector hanya sesudah memeriksa template, JavaScript, keadaan kondisional, dashboard dan halaman responsif.

## 10. Setup lokal dan deployment

### Lokal

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
npm test
npm start
```

Setelah membuat DB kosong, impor schema dengan MySQL CLI yang telah dikonfigurasi: `mysql -u <admin_db> -p <nama_database> < database/schema.sql`. Jangan memasukkan tanda `<...>` sebagai password atau username literal; ganti placeholder sesuai environment.

### Deployment

1. Buat backup dan database baru/target; jangan seed.
2. Impor schema dengan akun deployment terkontrol.
3. Buat `.env`/secret manager dengan secret unik, SMTP resmi, `NODE_ENV=production`, koneksi DB, `PORT`, dan reverse proxy HTTPS.
4. Buat tabel `app_sessions` melalui app startup atau provisioning terkontrol. Runtime memerlukan SELECT/INSERT/UPDATE/DELETE; hak CREATE dapat dicabut setelah tabel sesi dan tabel auxiliary lain disiapkan bila startup tidak lagi membuatnya.
5. Instal dependency memakai lockfile (`npm ci`), jalankan `npm test`, lalu `npm start` melalui process manager.
6. Periksa HTTPS/cookie Secure, login tiap role, CSRF, email di lingkungan uji, route, backup/restore, log, disk, memori, dan koneksi pool sebelum membuka akses.
7. Catat versi dan rencana rollback. Jangan menyalin database staging atau file `.staging` ke produksi.

Belum ada pipeline CI yang dikonfigurasi. `npm audit` sebelumnya tidak dapat menghubungi registry dari jaringan pemeriksaan; jalankan audit dependency dari jaringan yang mengizinkan registry.

## 11. Testing dan reproduksi staging

Unit test:

```powershell
npm test
```

Black-box dilakukan dengan app lokal dan schema staging khusus. `scripts/seed-stage.js` mengosongkan dan mengisi ulang semua tabel di database `spk_stage` pada `127.0.0.1:3307`; jangan pernah mengganti konstanta itu ke production. Seed ulang sebelum setiap runner karena alur reset mengubah password fixture.

```powershell
node scripts/seed-stage.js
node scripts/run-stage-blackbox.js
node scripts/stress-stage.js
```

Stress runner mengirim GET ke halaman login sesuai jumlah `STRESS_REQUESTS` dan `STRESS_CONCURRENCY`, default 1.500 dan 40. Hasil rinci tertulis ke `.staging/stress-results.json`. Runner tidak menguji operasi tulis/throughput produksi.

Jika MySQL staging tidak berjalan, mulai `mysqld` hanya dengan datadir `.staging/mysql-data`, bind `127.0.0.1`, port 3307. Jangan memakai layanan MySQL sekolah atau port 3306 untuk seed. Mulai app staging dengan `node scripts/start-stage-app.js`; hentikan app memakai `node scripts/stop-stage-app.js`, lalu shutdown hanya server port 3307. Jangan menghapus `.staging/mysql-data` saat proses database masih hidup.

Hasil uji tanggal edisi ini tercatat di `docs/LAPORAN-PENGUJIAN.md`; cakupan yang belum diuji dan checklist rencana ada di `docs/QA-PLAN.md`.

## 12. Build PDF buku

Sumber buku yang dapat diedit adalah `docs/BUKU-PANDUAN-SPK-KELAS-DIGITAL.md`. Generator `scripts/render-handbook.js` memakai PDFKit lokal dan menulis `artifacts/Buku-Panduan-SPK-Kelas-Digital.pdf`:

```powershell
node scripts/render-handbook.js
```

Setelah perubahan konten, periksa ukuran, jumlah halaman, halaman awal/tengah/akhir, teks tabel, karakter Indonesia, nomor halaman, dan pastikan tidak ada halaman kosong/potongan sebelum menyalin PDF.

## 13. Kesiapan dan pekerjaan tersisa

- Pengujian lokal tidak sama dengan penerimaan sekolah atau produksi.
- Jalankan browser/aksesibilitas manual dan seluruh kasus fungsi bisnis pada QA plan.
- Ulangi audit dependency saat registry dapat diakses.
- Uji soak, tulis, impor, ranking skala besar, ekspor, dan restore database.
- Review penempatan upload, re-encode foto, rate limit multi-instance, HTTPS/proxy, SMTP, dan hak database deployment.
- Minta pemilik proses menandatangani aturan metode, indikator, kuota dan kebijakan finalisasi.
