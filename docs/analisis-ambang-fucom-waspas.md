# Implementasi Rumus FUCOM dan WASPAS

## FUCOM

1. Operator mengurutkan kriteria dari paling penting hingga paling rendah.
2. Sistem membentuk bobot surrogate Rank Sum \(w_j=(n-j+1)/\sum_{k=1}^n k\) dari urutan tersebut.
3. Sistem menurunkan rasio otomatis untuk tiap pasangan berurutan: \(\varphi_j=w_j/w_{j+1}=(n-j+1)/(n-j)\), dibulatkan maksimal dua angka desimal. Untuk enam kriteria, φ yang dihasilkan adalah 1,20; 1,25; 1,33; 1,50; dan 2,00.
4. Kalkulator FUCOM mencari rasio bobot yang meminimalkan deviasi dari rasio berurutan dan rasio dua langkah. Bobot final hanya disimpan bila DFC < 0,025.

Pemetaan ini membuat operator cukup mengurutkan kriteria, tetapi merupakan Rank Sum yang dikonversi menjadi rasio FUCOM. Karena rasio otomatis dibuat dari bobot Rank Sum yang sama, DFC semestinya mendekati nol; ambang DFC tidak menjadi pengukur konflik preferensi independen.

Ambang DFC 0,025 dibagi dari `utils/bobotHelper.js` dan digunakan bersama oleh controller, helper, serta pemeriksaan final kriteria. Tidak ada ambang bobot minimum 3%.

## WASPAS

Normalisasi benefit memakai \(r_{ij}=x_{ij}/\max(x_j)\), dan cost memakai \(r_{ij}=\min(x_j)/x_{ij}\). Sistem menghitung \(Q1_i=\sum_j w_jr_{ij}\), \(Q2_i=\prod_jr_{ij}^{w_j}\), dan varians normalisasi \(Var(r_{ij})=(0,05r_{ij})^2\).

Untuk setiap alternatif/siswa, sistem menghitung:

\[
Var(Q1_i)=\sum_j w_j^2Var(r_{ij})
\]

\[
Var(Q2_i)=\sum_j\left(w_jQ2_i/r_{ij}\right)^2Var(r_{ij})
\]

\[
\lambda_i=Var(Q2_i)/(Var(Q1_i)+Var(Q2_i)),\quad
Q_i=\lambda_iQ1_i+(1-\lambda_i)Q2_i
\]

Karena varians normalisasi memakai galat relatif 5%, komponen varians Q2 disederhanakan secara numerik menjadi \(\sum_j(0,05w_jQ2_i)^2\); bentuk ini menghindari pembagian dengan nilai normalisasi nol. Jika kedua varians nol, sistem memakai \(\lambda_i=0\), sehingga nilai akhir tetap terdefinisi dan sama dengan WPM yang bernilai nol pada kasus degenerat tersebut.

Nilai lambda dapat berbeda antar siswa. Nilai lambda tiap siswa dan nilai WSM, WPM, Q, serta rank ditampilkan dalam detail perhitungan. Nilai Q yang tersimpan dipakai oleh ranking, laporan, dan finalisasi.

## Aturan lain

- Nilai Q dibandingkan setelah pembulatan 10 desimal untuk mendeteksi seri. Tie-breaker tetap memakai prioritas bobot kriteria, lalu ID siswa.
- Perhitungan ranking hanya dapat dijalankan bila peserta berminat lebih banyak daripada kuota. Ini aturan alur seleksi, bukan bagian rumus WASPAS.
