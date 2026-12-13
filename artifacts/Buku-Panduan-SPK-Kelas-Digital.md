# Buku Panduan Sistem Pendukung Keputusan Kelas Digital

**Panduan penggunaan, operasional, keamanan, dan pengujian**  
Edisi 2 · 13 Desember 2026

---

## Kata Pengantar

Buku ini menjelaskan cara menggunakan dan mengoperasikan SPK Kelas Digital secara tertib. Sistem mendukung pengelolaan periode seleksi, data siswa, minat, nilai, pembobotan FUCOM, pemeringkatan WASPAS, serta laporan. Isi panduan disusun untuk admin, operator, kepala sekolah, siswa, dan petugas teknis.

Gunakan sistem sesuai kewenangan akun. Perubahan data seleksi berdampak pada hasil akhir, sehingga setiap tahap perlu diperiksa sebelum diteruskan. Panduan ini juga memuat cara pengujian dan batas hasil pengujian lokal yang tersedia saat buku dibuat.

## Daftar Isi

1. Gambaran sistem dan alur kerja
2. Persiapan akses dan navigasi
3. Panduan administrator
4. Panduan operator
5. Panduan kepala sekolah
6. Panduan siswa
7. Periode, data, dan aturan konsistensi
8. FUCOM dan WASPAS
9. Laporan, ekspor, dan arsip
10. Keamanan akun dan privasi
11. Instalasi dan operasi teknis
12. Pengujian, penerimaan, dan pemecahan masalah
Lampiran A. Matriks hak akses · Lampiran B. Checklist operasional · Glosarium

## 1. Gambaran Sistem dan Alur Kerja

SPK Kelas Digital membantu sekolah mengelola seleksi calon peserta kelas digital. Sistem menyimpan periode, kriteria, data siswa, nilai, minat, akun, bobot, hasil peringkat, dan aktivitas pengguna. Hasil perhitungan membantu proses pengambilan keputusan; pihak sekolah tetap bertanggung jawab memeriksa data dan menetapkan keputusan.

Alur umum dimulai dari admin membuat periode dan akun operator. Operator mengisi atau mengimpor siswa, menyiapkan kriteria, meminta siswa mengisi pernyataan minat, melengkapi nilai, menyusun bobot, menghitung peringkat, memeriksa data, lalu menyiapkan laporan. Kepala sekolah meninjau ringkasan dan hasil. Setelah keputusan ditetapkan, operator/admin mengikuti prosedur finalisasi yang berlaku.

Urutan kerja yang disarankan:

1. Admin memastikan periode dan kuota benar. Sistem membuat enam kriteria dasar untuk periode baru.
2. Operator bersama tim penilai mengurutkan kriteria dan memasukkan perbandingan di Pembobotan Kriteria.
3. Hitung FUCOM. Lanjut hanya jika DFC di bawah 0,025 dan tiap bobot minimal 3 persen.
4. Setelah bobot konsisten, operator mengisi atau mengimpor data siswa. Sebelum bobot final, menu Data Siswa diblokir.
5. Operator membuat akun dan membagikan kartu akses secara aman. Siswa login, memilih berminat atau tidak, lalu siswa berminat mengisi empat pertanyaan.
6. Operator memeriksa semua respons. Input Nilai baru aktif setelah data siswa tersedia dan tidak ada siswa yang belum merespons.
7. Lengkapi nilai operator untuk semua kriteria, periksa validasi dan kelengkapan.
8. Hitung WASPAS hanya jika bobot tersedia, siswa berminat lebih banyak dari kuota, dan seluruh nilai peserta lengkap.
9. Tinjau peringkat, skor, seri dan seri yang melintasi batas kuota; unduh dan periksa laporan.
10. Operator finalisasi setelah verifikasi dan persetujuan internal. Sesudah final, data terkait terkunci dan siswa dapat melihat pengumuman.

Jangan mengubah kriteria atau nilai setelah hasil final tanpa prosedur pembukaan kembali yang ditetapkan sekolah. Simpan arsip hasil dan tanggal keputusan sesuai kebijakan retensi sekolah.

## 2. Persiapan Akses dan Navigasi

Gunakan alamat aplikasi resmi dari sekolah dan peramban yang diperbarui. Masuk dengan username atau NISN dan kata sandi milik sendiri. Jangan memakai akun bersama untuk pekerjaan rutin karena catatan aktivitas akan mengaitkan tindakan dengan akun yang masuk.

Menu yang terlihat bergantung pada peran. Dashboard menampilkan ringkasan dan jalan pintas. Form menggunakan tombol simpan atau kirim untuk menyimpan perubahan. Tabel dapat menyediakan pencarian, filter, dan tindakan per baris. Sebelum menghapus atau memfinalisasi, baca konfirmasi dan pastikan objek yang dipilih benar.

Menu staf yang tampil:

- **Admin:** Dashboard, Kelola Akun Operator dan Kepala Sekolah, Periode Seleksi, Kelola Kriteria, Log Aktivitas, Riwayat Periode.
- **Operator:** Dashboard, Kriteria, Pembobotan Kriteria, Data Siswa, Input Nilai, Perhitungan WASPAS, Laporan.
- **Kepala sekolah:** Dashboard, Hasil Ranking, Laporan.
- **Semua staf:** Profil dan Keluar berada di bagian bawah/atas layout.
- **Siswa:** portal untuk status, minat, form, ganti password, dan hasil sesuai tahap/periode.

Jika sesi berakhir karena tidak aktif, masuk kembali. Hindari membuka beberapa akun dalam satu profil peramban. Setelah selesai, gunakan tombol keluar dan tutup peramban pada perangkat bersama.

## 3. Panduan Administrator

### 3.1 Membuat periode seleksi

Buka **Periode Seleksi**. Tahun ajaran ditentukan otomatis oleh aplikasi dan tidak dapat diedit pada saat membuat periode. Masukkan kuota (minimal 30) dan tanggal mulai/selesai sesuai keputusan sekolah. Saat periode baru dibuat, periode lama ditutup dan enam kriteria dasar dibuat otomatis: Nilai Akademik, Hasil Psikotes, Kemampuan Komputer, Kepemilikan Perangkat Digital, Kondisi Ekonomi Keluarga, dan Minat Belajar Teknologi. Periksa halaman kriteria sebelum operator memulai pembobotan.

Sebelum menyimpan, periksa urutan tanggal dan kuota. Setelah periode dibuat, buka kembali detail periode dan cocokkan datanya dengan surat atau dokumen resmi.

### 3.2 Mengelola akun staf

Admin membuat akun operator atau kepala sekolah melalui menu akun. Gunakan alamat email yang dapat diakses pemilik akun, username yang unik, dan role yang sesuai. Kirim kredensial melalui saluran aman dan minta pemilik mengganti kata sandi awal.

Saat menonaktifkan akun, pastikan akun tersebut tidak sedang dibutuhkan untuk pekerjaan aktif. Akun kepala sekolah aktif dibatasi satu pada satu waktu; NIP wajib 18 digit. Email pembuatan akun harus memakai Gmail. Password pembuatan akun minimal enam karakter dan konfirmasinya harus sama. Gunakan tindakan reset password jika staf kehilangan akses; setelah reset, semua role staf yang terkena wajib mengganti password di dashboard sebelum menggunakan menu lain. Jangan menghapus akun sebagai pengganti audit.

### 3.3 Mengelola kriteria

Halaman **Kelola Kriteria** menampilkan kriteria periode. Periksa ejaan, jenis **benefit** atau **cost**, serta keterangan. Perubahan kriteria memengaruhi interpretasi data dan peringkat. Selesaikan koreksi sebelum FUCOM dihitung dan sebelum data siswa/nilai dikerjakan. Setelah hasil dikunci/final, perubahan ditolak oleh alur aplikasi.

### 3.4 Log dan riwayat

Gunakan halaman log untuk meninjau tindakan yang dicatat. Periksa waktu, pelaku, dan objek terkait. Riwayat hasil membantu meninjau keputusan dan perubahan status. Catatan aplikasi bukan pengganti backup database dan dokumen persetujuan resmi.

### 3.5 Profil dan keamanan akun staf

Menu **Profil** menyediakan pengubahan nama, password, dan foto. Isi nama resmi karena nama profil operator dipakai sebagai nama responden FUCOM. Password mandiri harus dimasukkan sesuai validasi halaman, dan foto dibatasi ke PNG/JPG/JPEG dengan ukuran maksimal 2 MB. Setelah selesai, simpan dan periksa pesan hasil.

Jika password terlupa, buka **Lupa Password** dari login dan masukkan email Gmail yang terkait akun. Bila akun terdaftar dan aktif, kode dikirim ke email. Respons pada layar tidak membocorkan apakah alamat ada. Kode berlaku sampai password baru berhasil disimpan; tidak ada hitung mundur tersendiri. Setelah login dengan kode, dashboard menampilkan panel wajib ganti password sebelum menu lain dapat diakses. Isi password baru dan konfirmasi, lalu simpan. Alur ini berlaku bagi admin, operator, dan kepala sekolah. Permintaan reset baru mengganti kode sebelumnya. Jika ada permintaan reset yang tidak dikenal, segera ganti password dan laporkan ke admin.

## 4. Panduan Operator

### 4.1 Mengelola data siswa

Pastikan FUCOM sudah final dan konsisten; tombol pengelolaan siswa memang dinonaktifkan sebelum tahap ini. Pada **Data Siswa**, pilih **Unduh Template**, isi file, lalu impor atau pilih **Tambah Siswa**. NISN tepat 10 digit, angka saja, dan unik untuk periode. Nama hanya huruf, spasi, apostrof, titik, dan strip. Sekolah asal dibatasi ke SMP/MTs/SMPLB/Paket B/SKB-SPNF; SMA/SMK/MA dan SD ditolak. Jenis kelamin memakai L/P. Pekerjaan ayah/ibu boleh kosong dan disimpan sebagai “Tidak bekerja”.

Untuk impor Excel, jangan mengganti nama atau urutan kolom. Simpan NISN sebagai teks agar nol di depan tidak hilang. Hapus baris contoh, jangan memasukkan formula yang tidak diperlukan, dan pastikan ekstensi serta isi file sesuai. Batas file 5 MB. Setelah impor, baca jumlah berhasil/gagal dan rincian baris; perbaiki file sumber lalu impor kembali hanya baris yang memang belum tersimpan.

### 4.2 Akun siswa dan minat

Gunakan tindakan generate akun pada menu Data Siswa, lalu cetak kartu akun dari halaman **Kartu Akun**. Berikan kartu kepada siswa/orang tua melalui saluran tertutup. Password awal siswa wajib diganti di halaman ganti password siswa. Reset akun siswa memakai menu reset oleh admin/operator; siswa kemudian masuk dengan password baru sementara dan membuat password pribadi minimal delapan karakter. Alur reset email staf tidak berlaku untuk record akun siswa.

Pantau status respons siswa. Hubungi siswa yang belum merespons melalui jalur sekolah. Perubahan status minat perlu mengikuti pilihan siswa dan bukti komunikasi yang berlaku. Hindari mengubah pilihan siswa tanpa persetujuan.

Halaman **Data Siswa** merangkum status akun, status minat, dan tindakan lanjutan. Gunakan pencarian nama/NISN serta filter yang tersedia. Baris dengan status belum merespons membantu operator menindaklanjuti. Sebelum menghapus, cek bahwa siswa belum memberikan respons; tindakan massal perlu diperiksa dengan teliti.

### 4.3 Mengisi nilai

Setelah semua siswa merespons minat dan operator menyelesaikan statusnya, buka **Input Nilai**. Ada dua skala: Nilai Akademik/Hasil Psikotes menggunakan rentang 0–100 dan dapat memakai desimal; kriteria lain memakai bilangan bulat 1–5. Template impor menyediakan kolom sesuai kriteria. NISN mengidentifikasi siswa; jangan mengubah header. Halaman menampilkan alasan tiap baris yang ditolak. Siswa yang memilih tidak berminat tidak diberi nilai dan tidak masuk ranking. Perubahan nilai sebelum finalisasi mengosongkan hasil ranking; hitung ulang WASPAS.

### 4.4 Menghitung dan memeriksa hasil

Pada menu **Pembobotan Kriteria**, nama responden diambil dari profil operator yang masuk. Pastikan profil menampilkan nama yang benar. Urutkan semua kriteria dari paling penting ke kurang penting. Isi nilai perbandingan antar kriteria bersebelahan: angka lebih dari 0 sampai 9, maksimal dua desimal, dan kriteria yang ditempatkan lebih awal harus bernilai minimal 1 dibanding kriteria setelahnya. Nilai moderat 1–4 disarankan. Sistem menerima satu responden untuk alur ini.

Simpan perbandingan, tekan **Hitung Bobot FUCOM**, dan periksa DFC. Untuk alur aplikasi saat ini DFC harus di bawah 0,025 serta bobot terendah minimal 3%. Jika belum lolos, pilih **Edit**, perbaiki masukan bersama tim, simpan, lalu hitung lagi. Setelah lolos, bobot final terkunci. Data siswa baru dapat dikelola setelah titik ini.

Di **Perhitungan WASPAS**, baca tabel Status Kesiapan. Jumlah siswa berminat wajib lebih besar daripada kuota; semua kriteria perlu memiliki bobot dan semua nilai peserta harus lengkap. Tekan **Hitung Ranking WASPAS**. Langkah berikutnya menampilkan rincian kalkulasi, ranking, status diterima/tidak diterima dan seri. Bila nilai Q sama, urutan memakai nilai normalisasi kriteria berprioritas/bobot tinggi, kemudian ID siswa untuk kasus identik. Periksa khusus kelompok seri yang melintasi kuota; sistem menandainya agar keputusan tidak dilakukan tanpa peninjauan.

Setelah hasil benar, buka **Laporan**, pilih periode, unduh PDF dan cocokkan jumlah siswa, kuota, bobot, serta hasil ranking. Tombol **Finalisasi Hasil** pada WASPAS mengunci hasil. Sistem menolak finalisasi jika hasil sudah usang dibanding perubahan data. Jika input berubah, jalankan ulang hitungan dan periksa ulang laporan sebelum finalisasi.

Simpan waktu perhitungan dan parameter yang digunakan. Jika input berubah, hitung ulang sebelum laporan dibagikan. Pastikan seluruh penjelasan hasil selaras dengan aturan seleksi sekolah.

### 4.5 Tindakan akhir operator

Pada hasil ranking operator, gunakan pencarian nama/NISN, buka detail bila tersedia, lalu cocokkan jumlah peserta dengan kuota. Jika kelompok seri berada tepat pada batas kuota, jangan membuat keputusan hanya dari urutan tie-break; diskusikan dan dokumentasikan aturan sekolah. Setelah disetujui, klik **Finalisasi Hasil** dan konfirmasi. Setelah final, nilai, bobot, hasil, kriteria dan periode terkait terkunci. Jika tombol hitung atau edit nonaktif, baca alasan yang tampil di halaman sebelum menghubungi admin.

## 5. Panduan Kepala Sekolah

Dashboard kepala sekolah menyajikan ringkasan periode, peserta, hasil, dan kemajuan pekerjaan. Gunakan laporan dan ranking untuk meninjau gambaran seleksi. Periksa tanggal periode, jumlah peserta, kuota, dan definisi status sebelum menarik kesimpulan.

Tinjau kasus di batas kuota dan kelompok nilai sama secara khusus. Mintalah operator menjelaskan sumber nilai dan parameter jika ada angka yang tidak sesuai. Persetujuan akhir dan keputusan seleksi dilakukan menurut kewenangan sekolah, bukan otomatis dari tampilan dashboard.

## 6. Panduan Siswa

Masuk dengan NISN dan password pada kartu akun. Pada login pertama/reset, ganti password jika diminta sebelum membuka portal. Beranda menampilkan tahapan untuk periode akun. Jika berminat, pilih jalur berminat dan jawab empat pertanyaan skala 1–5: minat belajar teknologi, kepemilikan perangkat, kondisi ekonomi/kuota internet, serta kemampuan komputer. Semua wajib diisi. Periksa jawaban dan tekan simpan. Jawaban disimpan menjadi nilai kriteria yang sesuai.

Jika tidak berminat, pilih opsi tersebut hanya setelah membaca penjelasan. Aplikasi meminta dua tahap konfirmasi; pilihan akhir menonaktifkan akun seleksi dan sesi siswa diakhiri. Bila periode ditutup atau hasil difinalisasi, perubahan minat/form terkunci. Untuk salah pilih sebelum periode terkunci, hubungi operator sekolah dan ikuti prosedur sekolah.

Gunakan perangkat pribadi bila memungkinkan. Jangan mengirim kata sandi atau jawaban melalui kanal publik. Jika salah memilih atau akun terkunci, hubungi operator sekolah; jangan membuat akun baru sendiri.

## 7. Periode, Data, dan Aturan Konsistensi

Setiap siswa, kriteria, nilai, dan hasil harus terhubung dengan periode yang tepat. Sebelum operasi massal, periksa pemilih periode. Perubahan periode aktif dapat mengubah data yang ditampilkan di dashboard.

Gunakan prinsip berikut:

- Satu NISN merujuk kepada satu siswa pada konteks periode yang diatur aplikasi.
- Setiap nilai merujuk kepada siswa dan kriteria yang benar.
- Kriteria benefit dan cost harus sesuai definisi indikator.
- Nilai yang tidak diketahui tidak boleh diganti tanpa kebijakan eksplisit.
- Setelah finalisasi, perubahan harus tercatat dan mendapat otorisasi.
- Ekspor laporan harus menjaga kerahasiaan data pribadi.

Jika ada ketidaksesuaian, hentikan tahap hitung, dokumentasikan baris/objek terkait, koreksi dari sumber, lalu ulangi validasi.

## 8. FUCOM dan WASPAS

### 8.1 FUCOM

FUCOM (Full Consistency Method) digunakan untuk memperoleh bobot kriteria dari urutan kepentingan dan perbandingan relatif. Dalam implementasi ini urutan kriteria menghasilkan rasio kumulatif. Bobot mentah adalah kebalikan rasio lalu dinormalisasi agar totalnya satu. Sistem menghitung DFC sebagai deviasi maksimum antara rasio bobot aktual dan perbandingan berurutan, termasuk hubungan transitif dua langkah. Ambang yang dipakai aplikasi adalah DFC < 0,025 dan tidak ada bobot < 0,03. Perlakukan nilai tersebut sebagai aturan implementasi yang perlu disetujui pembimbing/pihak sekolah.

### 8.2 WASPAS

WASPAS (Weighted Aggregated Sum Product Assessment) menggabungkan pendekatan jumlah berbobot dan produk berbobot. Setiap siswa menjadi alternatif, nilai kriteria menjadi atribut, dan bobot FUCOM menjadi bobot atribut. Kriteria benefit dinormalisasi dengan nilai/max; cost memakai min/nilai. Skor WSM menjumlahkan normalisasi × bobot. Skor WPM mengalikan normalisasi pangkat bobot. Nilai akhir Q = 0,5 × WSM + 0,5 × WPM (lambda default 0,5). Untuk nilai kriteria kosong, fungsi kalkulator mengisi titik tengah rentang observasi, tetapi halaman kesiapan normalnya mencegah hitung jika peserta belum lengkap. Jangan mengandalkan imputasi untuk mengganti data sumber yang belum ada.

Interpretasi hasil membutuhkan pemeriksaan input dan aturan. Perhatikan normalisasi, data kosong, seri, dan kuota. Perubahan data atau bobot memerlukan perhitungan ulang. Uji kalkulator dengan contoh kecil yang dapat dihitung manual sebelum dipakai pada seleksi nyata.

## 9. Laporan, Ekspor, dan Arsip

Sebelum mengunduh laporan, pilih periode yang benar dan cocokkan total peserta. Periksa nama, status, ranking, bobot, dan kuota pada halaman atau file hasil. Buka file setelah unduh dan pastikan tidak rusak serta karakter tampil benar.

Simpan salinan final sesuai kebijakan sekolah, sertakan tanggal, periode, versi parameter, dan pihak yang memeriksa. Lindungi file yang memuat NISN atau data pribadi. Jangan mengirim laporan mentah ke penerima yang tidak berwenang.

## 10. Keamanan Akun dan Privasi

Gunakan kata sandi panjang dan unik. Jangan gunakan kata sandi contoh pada sistem nyata. Bila lupa kata sandi, gunakan formulir resmi dan akses email milik sendiri. Kode akses acak tidak memiliki hitung mundur terpisah: kode itu berlaku sampai pemilik akun berhasil menyimpan kata sandi baru. Setelah permintaan reset baru, kode sebelumnya tergantikan. Setelah login dengan kode, panel wajib ganti password memblokir halaman sistem lain sampai password baru dan konfirmasinya cocok dan tersimpan. Kebijakan ini berlaku untuk akun staf yang direset melalui email dan reset admin; akun siswa mengikuti alur reset akun siswa tersendiri.

Admin teknis harus mengaktifkan HTTPS pada deployment, mengatur secret sesi acak yang kuat, membatasi akses database, mengamankan backup, dan menetapkan retensi. Jangan menaruh file `.env`, kata sandi, dump produksi, atau data siswa di repositori publik.

Unggah dokumen hanya melalui menu resmi dan format yang diterima. Jangan membuka file tak dikenal dari pihak lain. Laporkan email reset yang tidak diminta, sesi yang mencurigakan, atau perangkat yang hilang kepada pengelola.

## 11. Instalasi dan Operasi Teknis

### 11.1 Prasyarat

Deployment membutuhkan Node.js kompatibel dengan dependensi proyek, MySQL/MariaDB yang sesuai skema, akses jaringan aplikasi ke database, dan pengaturan email untuk pengiriman notifikasi. Versi produk perlu dikunci dan diuji sebelum pembaruan.

### 11.2 Konfigurasi

Salin konfigurasi contoh lokal yang dikelola tim, lalu isi nama database, host, pengguna dengan hak minimum, secret sesi acak sekurang-kurangnya 32 karakter, dan kredensial SMTP. Jangan menyalin konfigurasi staging ke produksi. Pastikan `NODE_ENV=production`, HTTPS di reverse proxy, dan nilai `TRUST_PROXY` hanya mencakup proxy tepercaya.

Versi aplikasi ini menggunakan tabel `app_sessions` untuk sesi. Siapkan tabel melalui skrip/migrasi deployment dengan akun DB yang haknya sesuai. Hindari memberikan hak administratif penuh pada akun runtime.

### 11.3 Menjalankan dan memantau

Pasang dependensi dari lockfile yang disetujui. Jalankan migrasi/backup sesuai prosedur, mulai aplikasi melalui process manager, lalu periksa log startup dan koneksi database. Pantau ruang disk, memori, jumlah koneksi, error 5xx, kegagalan SMTP, serta keberhasilan backup.

Sebelum upgrade, backup database dan file yang diperlukan. Uji restore di lingkungan terpisah. Siapkan prosedur rollback versi aplikasi dan skema. Jangan menjalankan skrip pembersihan atau seed pada database produksi.

## 12. Pengujian, Penerimaan, dan Pemecahan Masalah

### 12.1 Checklist penerimaan

- Login, logout, dan pembatasan role berfungsi untuk tiap peran.
- Semua form perubahan ditolak bila token CSRF tidak valid.
- Reset kata sandi menghasilkan kode acak dan memerlukan kata sandi baru.
- Impor menolak file dengan signature tidak sesuai.
- Siswa menyelesaikan alur minat dan form.
- Nilai, bobot, peringkat, seri, dan laporan cocok dengan fixture yang diperiksa.
- Tidak ada data lintas periode yang muncul tanpa hak.
- Backup dapat dipulihkan ke database uji.

### 12.2 Hasil uji pada edisi ini

Unit test: 15 lulus. Kompilasi template: 36 EJS berhasil. Pemeriksaan sintaks: 88 JavaScript berhasil. Black-box staging lokal: 44 kasus berhasil, termasuk reset dan ganti password untuk admin, operator, serta kepala sekolah. Uji beban: 1.500 GET halaman login pada 40 worker, tanpa error; throughput 409,78 request/detik, median 90,47 ms, p95 126,52 ms, p99 226,48 ms.

Semua angka di atas adalah hasil pada mesin pengembangan dengan database staging lokal dan fixture sintetis. Hasil tersebut bukan sertifikasi keamanan, bukan uji multi-instance, bukan uji browser otomatis, dan bukan bukti kapasitas server produksi. Pengujian stress dilakukan pada satu endpoint baca/login, belum mencakup beban tulis, impor besar, ekspor PDF, soak panjang, atau banyak pengguna nyata.

### 12.3 Pemecahan masalah

**Tidak dapat masuk:** pastikan username/NISN, kata sandi, status akun, dan koneksi jaringan. Setelah beberapa kegagalan, tunggu jendela pembatasan. Minta admin memeriksa status akun.

**Email reset tidak diterima:** periksa alamat terdaftar, folder spam, koneksi SMTP, dan log aplikasi. Respons publik tetap generik untuk melindungi privasi. Minta operator teknis memeriksa sink/log aman, jangan meminta kode dikirim melalui chat publik.

**Impor ditolak:** gunakan template terbaru, pastikan ekstensi dan signature file sesuai, ukuran di bawah batas, header tetap, serta data bersih. Baca pesan kesalahan per baris.

**Hasil tidak sesuai:** pastikan periode, daftar siswa, status minat, nilai, jenis benefit/cost, bobot, dan kuota. Koreksi sumber, hitung ulang, lalu bandingkan dengan perhitungan manual pada sampel.

**Sesi berakhir:** masuk ulang. Jika berulang, periksa waktu server, cookie HTTPS, reverse proxy, koneksi database, serta hak akses tabel sesi.

## Lampiran A. Matriks Hak Akses

| Kegiatan | Admin | Operator | Kepala sekolah | Siswa |
|---|---:|---:|---:|---:|
| Mengelola akun staf | Ya | Tidak | Tidak | Tidak |
| Mengelola periode/kriteria | Ya | Sesuai route aplikasi | Baca ringkasan | Tidak |
| Mengelola siswa dan nilai | Tidak/terbatas sesuai aplikasi | Ya | Baca laporan | Data sendiri sesuai alur |
| FUCOM dan WASPAS | Tidak/terbatas sesuai aplikasi | Ya | Tinjau hasil | Tidak |
| Melihat laporan | Ya | Ya | Ya | Informasi sendiri bila tersedia |
| Mengisi minat/form siswa | Tidak | Tidak | Tidak | Ya |

Hak akses aktual ditentukan middleware dan route pada versi aplikasi yang dipasang. Gunakan matriks ini sebagai ringkasan pengguna; verifikasi kembali sebelum perubahan versi.

## Lampiran B. Checklist Operasional Periode

**Sebelum dibuka:** periode, kuota, kriteria, instrumen, akun operator, template impor, dan pemberitahuan siswa diperiksa.

**Saat berjalan:** respons minat, data siswa, kelengkapan nilai, log perubahan, dan kegagalan email dipantau.

**Sebelum hasil dibagikan:** hitung ulang, cek seri dan batas kuota, verifikasi sampel, tinjau laporan, dan minta persetujuan pejabat berwenang.

**Setelah selesai:** finalisasi sesuai prosedur, ekspor laporan, simpan arsip, backup, tutup akses sementara bila perlu, dan catat pelajaran untuk periode berikutnya.

## Glosarium

**Alternatif:** objek yang dibandingkan, dalam sistem ini siswa peserta.  
**Benefit:** kriteria dengan nilai lebih tinggi yang dianggap lebih baik.  
**Cost:** kriteria dengan nilai lebih rendah yang dianggap lebih baik.  
**CSRF:** serangan yang mencoba mengirim perubahan menggunakan sesi browser korban; token CSRF membantu menolak permintaan tersebut.  
**FUCOM:** metode penentuan bobot kriteria berdasarkan urutan dan perbandingan preferensi.  
**NFR:** kebutuhan nonfungsional seperti kinerja, keamanan, dan ketersediaan.  
**Periode:** rentang seleksi yang membatasi data dan hasil.  
**WASPAS:** metode pemeringkatan yang menggabungkan model jumlah dan produk berbobot.

---

**Akhir buku panduan** · Simpan salinan ini bersama dokumentasi versi aplikasi dan prosedur sekolah yang berlaku.
