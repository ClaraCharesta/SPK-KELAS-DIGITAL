# Laporan Pemeriksaan dan Pengujian SPK Kelas Digital

**Tanggal:** 13 Desember 2026  
**Ruang lingkup:** tinjauan perubahan keamanan, CSS, sintaks, template, unit test, Black-box, NFR lokal, dan audit dependensi.  
**Lingkungan:** staging terisolasi pada `127.0.0.1:3100`, MySQL staging pada `127.0.0.1:3307`, data sintetis saja.

## Ringkasan

| Pemeriksaan | Hasil |
|---|---:|
| Unit test Node | 15 lulus, 0 gagal |
| Sintaks JavaScript | 88 file lulus, 0 gagal |
| Kompilasi EJS | 36 template lulus, 0 gagal |
| Black-box staging | 45 kasus lulus, 0 gagal |
| Template Excel | 2 file terunduh dan berhasil dibuka kembali |
| NFR staging | 4 profil; 0 request gagal; p95 puncak dicatat di laporan NFR |
| Stress `GET /login` | 1.500 request, concurrency 40, 0 error |
| Audit dependensi | 0 Critical, 2 High, 6 Moderate; detail paket dan sisa risiko terlampir |

Stress test mengukur satu endpoint pada mesin pengembangan. Durasi 3,66 detik; throughput 409,78 request/detik; latency median 90,47 ms, p95 126,52 ms, p99 226,48 ms, maksimum 259,69 ms. Angka ini bukan SLO atau kapasitas produksi.

Uji NFR pada dashboard admin/operator/kepala sekolah mencapai p95 1.012,56 ms pada concurrency 30 tanpa request gagal. Profil puncak concurrency 80 juga tidak menghasilkan error, tetapi p95 naik menjadi 2.604,64 ms; batas 2 detik untuk beban normal tidak tercapai pada tekanan puncak. Soak 90 detik p95 200,16 ms tanpa error.

## Perubahan yang Ditinjau

- Reset lupa kata sandi menggunakan kode acak URL-safe 24 karakter. Kode tetap berlaku sampai pengguna berhasil mengganti kata sandi; setelah perubahan sukses, kode lama tidak lagi cocok dengan hash akun.
- Token CSRF diterapkan pada request perubahan state; logout memakai POST.
- Sesi memakai store MySQL, secret sesi divalidasi, dan ID sesi diregenerasi setelah login.
- Pembatasan percobaan login/reset diterapkan; pesan login dibuat generik.
- JSON yang disisipkan dalam script di-escape; beberapa handler inline diganti dengan atribut data yang di-escape dan event listener.
- Upload diberi batas dan validasi signature awal; upload tidak sah diuji dan ditolak.
- SheetJS ditingkatkan ke 0.20.3 dari tarball resmi; `xlsx` dan `xls` sintetis lulus round-trip. Multer ditingkatkan ke 2.5.0 dan batas kedalaman/index field multipart diterapkan. Nodemailer ditingkatkan ke 10.6.6.
- CSS inline statis dipindah ke stylesheet; 5 atribut inline yang tersisa menggunakan nilai dinamis dari data server.
- CSS diperiksa terhadap 36 template: 21 stylesheet direferensikan dengan benar dan 57 aturan usang yang bisa dipastikan tidak dipakai dihapus.
- Komentar kode dihapus. Helper `hashGenerator.js` tidak lagi memiliki kata sandi bawaan.

## Cakupan Black-box

Runner `scripts/run-stage-blackbox.js` menguji halaman login, token CSRF, login gagal/berhasil, pergantian ID sesi, akses halaman menurut role, larangan lintas role, logout terlindungi, portal siswa, reset kode dan ganti password untuk admin/operator/kepala sekolah, respons generik email yang tidak terdaftar, serta penolakan signature palsu untuk Excel dan foto. Uji reset tambahan mengirim dua permintaan berurutan dan membuktikan kode pertama ditolak, sedangkan kode terbaru dapat dipakai sampai password baru disimpan.

Fixture perlu disiapkan ulang sebelum setiap pengulangan melalui `node scripts/seed-stage.js`, karena pengujian reset kata sandi memang mengubah password akun admin sintetis.

Staging memakai struktur tabel dari skema lokal, tetapi fixture pengguna, periode, kriteria, siswa, dan nilai dibuat sintetis. Tidak ada baris siswa produksi yang disalin. Email tidak dikirim ke SMTP eksternal; sink lokal dipakai untuk memeriksa konten reset.

## Batas dan Risiko yang Masih Terbuka

1. **Kode reset tidak kedaluwarsa berdasarkan waktu.** Ini kebijakan yang diminta pemilik; permintaan kedua mengganti kode pertama, dan kode berlaku sampai password diganti. Lindungi email akun.
2. **Audit npm masih menemukan 2 High dan 6 Moderate.** Critical sudah nol setelah pembaruan kompatibel. Temuan tersisa bersumber dari rantai ExcelJS 4.4.0 yang digunakan untuk menghasilkan workbook template; `npm audit fix --force` akan memilih perubahan major yang dapat merusak generator, jadi tidak dijalankan. Audit JSON lengkap berada di paket hasil.
3. **Kinerja pada 80 request serentak melambat.** Semua request tetap berhasil, tetapi p95 harus dibandingkan dengan target penerimaan dan kapasitas mesin. Nilai uji satu host bukan jaminan produksi.
4. **Cakupan fungsional belum menguji seluruh kombinasi bisnis.** Impor valid end-to-end dengan variasi data, finalisasi dan rollback multi-tabel, lintas periode, dan semua keluaran laporan perlu uji penerimaan manual sekolah.
5. **Uji browser aksesibilitas dan kompatibilitas visual belum dijalankan.** Tidak ada browser automation/renderer di lingkungan ini; pemeriksaan keyboard, kontras, screen reader, dan ukuran layar perlu dilakukan sebelum sidang/rilis.
6. **HTTPS, SMTP sekolah, backup/restore, dan soak panjang belum diuji.** Cookie Secure/HSTS hanya aktif pada konfigurasi HTTPS produksi; uji lokal menggunakan SMTP sink dan data sintetis.
7. **Validasi signature bukan sanitasi/re-encode gambar.** Foto yang lolos pemeriksaan signature tetap memerlukan re-encode dan kebijakan penyimpanan aman untuk pengerasan produksi.
8. **Tabel sesi dibuat aplikasi saat startup jika belum tersedia.** Siapkan `app_sessions` dalam migrasi deployment dan batasi hak akun runtime.

Karena batas di atas, hasil ini mendukung kesiapan uji coba akademik terkontrol pada staging. Hasil ini bukan sertifikasi keamanan dan belum cukup untuk menyatakan siap produksi tanpa tindak lanjut risiko.

## Artefak

Dokumentasi teknis tersedia di `docs/DOKUMENTASI-TEKNIS.md`; audit CSS di `docs/AUDIT-CSS.md`; hasil NFR dan dependensi di `docs/NFR-RESULTS.md`.

- `docs/BUKU-PANDUAN-SPK-KELAS-DIGITAL.md` — sumber buku panduan.
- `artifacts/Buku-Panduan-SPK-Kelas-Digital.pdf` — buku panduan berdesain.
- `artifacts/Pengujian/` — salinan JSON black-box, NFR, audit npm, unduhan template, dan laporan.
- `scripts/run-stage-blackbox.js` dan `scripts/stress-stage.js` — runner yang dapat diulang pada staging serupa.

Folder `.staging` diabaikan Git. Pertahankan database sintetis hanya bila pengujian akan diulang; hapus sink email uji setelahnya karena memuat kode reset sementara. Tidak ada layanan yang diuji terhadap database produksi.
