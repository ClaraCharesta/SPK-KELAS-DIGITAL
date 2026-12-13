# Audit CSS

Tanggal pemeriksaan: 13 Desember 2026.

## Hasil

- 21 stylesheet diperiksa dan semua referensi CSS statis dari 36 template EJS menunjuk file yang tersedia.
- 57 aturan selector dihapus dari 29 kelompok kelas yang tidak dirujuk oleh template/JavaScript proyek, termasuk grid statistik lama, layout legenda lama, style input skala lama dan beberapa selector halaman siswa/kepala sekolah.
- Selector badge dan ranking yang dapat dirakit dari role/status/ranking dinamis dipertahankan meskipun namanya tidak muncul utuh di template.
- Semua blok `<style>` EJS statis sudah dipindah ke CSS eksternal. Lima atribut `style` yang tersisa mengandung nilai data dinamis untuk warna/persentase grafik.
- Utility CSS bersama saat ini bernama `public/css/view-style-utilities.css`. Nama lama `extracted-inline-styles.css` menjelaskan asal migrasinya, bukan stylesheet yang aman dihapus.

## Batas metode

Audit unused menggunakan pencarian nama selector pada template EJS dan JavaScript. Audit statis tidak bisa membuktikan class yang dihasilkan oleh data runtime, HTML pihak ketiga, atau konten database. Karena itu selector badge/status/rank dinamis tidak dihapus hanya karena tidak ada literal class utuh di source. Jalankan `node scripts/audit-css-selectors.js` setelah menambah halaman atau komponen.

Periksa kembali halaman pada ukuran desktop dan mobile saat review visual sebelum rilis. Audit ini memastikan referensi file tersedia; ia bukan pengganti screenshot/browser visual regression.
