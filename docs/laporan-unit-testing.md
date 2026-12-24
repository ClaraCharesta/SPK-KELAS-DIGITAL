# Laporan Unit Testing Sistem SPK Kelas Digital

**Tanggal pelaksanaan:** 21 Desember 2026  
**Jenis pengujian:** unit test otomatis memakai Node.js Test Runner  
**Perintah:** `node --experimental-test-coverage --test --test-reporter=tap`  
**Hasil eksekusi:** 148/148 lulus; 0 gagal; 0 skip; 0 dibatalkan  

## 1. Ruang lingkup dan cara membaca hasil

Tabel di bawah memuat seluruh judul test yang ditemukan di berkas `tests/*.test.js` dan dicocokkan dengan ringkasan eksekusi TAP. Controller yang sudah memiliki pengujian mencakup autentikasi, FUCOM, WASPAS, nilai, periode, laporan, siswa, profil, portal siswa, dan administrasi akun. Middleware, kalkulator, helper, pendaftaran route, email dengan mock, dan penyimpanan sesi dengan fake pool juga diuji.

Controller test mengisolasi database dan layanan melalui mock. Karena itu, status LULUS berarti perilaku unit pada skenario yang tertulis berhasil; status ini tidak membuktikan query MySQL, route end-to-end, atau integrasi layanan nyata lulus.

## 2. Ringkasan hasil dan coverage

| Indikator | Hasil |
| --- | ---: |
| Jumlah test | 148 |
| Lulus | 148 |
| Gagal | 0 |
| Skip / dibatalkan | 0 / 0 |
| Durasi suite | 1559 ms |
| Line coverage seluruh berkas yang diinstrumentasi Node | 57.57% |
| Branch coverage seluruh berkas yang diinstrumentasi Node | 65.67% |
| Function coverage seluruh berkas yang diinstrumentasi Node | 73.29% |

Coverage merupakan cakupan eksekusi pada berkas aplikasi yang terinstrumentasi oleh runner, bukan persentase jaminan bebas bug. Modul yang tidak dimuat oleh suite tidak otomatis tercakup.

## 3. Tabel lengkap setiap test case

Tabel ini dibuat dari judul test pada semua file suite dan dikonfirmasi jumlahnya terhadap output runner. Setiap baris ditampilkan.

| No. | Modul | Berkas test | Test case | Hasil |
| ---: | --- | --- | --- | :---: |
| 1 | authController.test | `authController.test.js` | staff login accepts matching bcrypt password and regenerates session | LULUS |
| 2 | authController.test | `authController.test.js` | staff login rejects an incorrect password with generic error | LULUS |
| 3 | authController.test | `authController.test.js` | student login accepts a valid account and creates a student session | LULUS |
| 4 | authController.test | `authController.test.js` | forgot password uses the same response for unknown email | LULUS |
| 5 | authController.test | `authController.test.js` | forgot password hashes a temporary credential, requires replacement, and sends email | LULUS |
| 6 | authController.test | `authController.test.js` | logout destroys session, clears cookie, and redirects to login | LULUS |
| 7 | authMiddleware.test | `authMiddleware.test.js` | authentication middleware redirects anonymous requests to login | LULUS |
| 8 | authMiddleware.test | `authMiddleware.test.js` | authentication middleware allows an authenticated request | LULUS |
| 9 | authMiddleware.test | `authMiddleware.test.js` | role middleware permits an allowed role and rejects a disallowed role | LULUS |
| 10 | authMiddleware.test | `authMiddleware.test.js` | password change guard allows only restricted routes until password changes | LULUS |
| 11 | authMiddleware.test | `authMiddleware.test.js` | password change guard allows ordinary routes after password change | LULUS |
| 12 | autoTutupPeriode.test | `autoTutupPeriode.test.js` | auto close middleware calls downstream handler after checking expired periods | LULUS |
| 13 | autoTutupPeriode.test | `autoTutupPeriode.test.js` | auto close middleware continues when the model throws | LULUS |
| 14 | bobotHelper.test | `bobotHelper.test.js` | weight helper uses the configured DFC threshold | LULUS |
| 15 | bobotHelper.test | `bobotHelper.test.js` | weight helper returns false when no stored weights exist | LULUS |
| 16 | bobotHelper.test | `bobotHelper.test.js` | weight helper returns false when DFC is missing | LULUS |
| 17 | bobotHelper.test | `bobotHelper.test.js` | weight helper considers DFC below threshold final and boundary not final | LULUS |
| 18 | csrfProtection.test | `csrfProtection.test.js` | CSRF middleware creates a session-bound token on safe page requests | LULUS |
| 19 | csrfProtection.test | `csrfProtection.test.js` | CSRF middleware rejects a state change without the session token | LULUS |
| 20 | csrfProtection.test | `csrfProtection.test.js` | CSRF middleware accepts matching form and request-header tokens | LULUS |
| 21 | csrfProtection.test | `csrfProtection.test.js` | multipart uploads are checked after the parser has read their form token | LULUS |
| 22 | fileSignatureMiddleware.test | `fileSignatureMiddleware.test.js` | file signature middleware skips requests without a file | LULUS |
| 23 | fileSignatureMiddleware.test | `fileSignatureMiddleware.test.js` | file signature middleware accepts an XLSX ZIP header | LULUS |
| 24 | fileSignatureMiddleware.test | `fileSignatureMiddleware.test.js` | file signature middleware accepts a PNG header | LULUS |
| 25 | fileSignatureMiddleware.test | `fileSignatureMiddleware.test.js` | file signature middleware rejects unsupported extension and removes upload | LULUS |
| 26 | fileSignatureMiddleware.test | `fileSignatureMiddleware.test.js` | file signature middleware rejects a content and extension mismatch | LULUS |
| 27 | fileSignatureMiddleware.test | `fileSignatureMiddleware.test.js` | file signature middleware forwards filesystem errors to next | LULUS |
| 28 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM normalizes two criterion weights and returns expected order | LULUS |
| 29 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM calculates three weights from sequential comparison ratios | LULUS |
| 30 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM DFC returns maximum adjacent and two-step ratio deviation | LULUS |
| 31 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM rejects fewer than two criteria | LULUS |
| 32 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM rejects comparison count that does not match criteria | LULUS |
| 33 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM rejects non-finite and non-positive comparison values | LULUS |
| 34 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM rejects comparison below one and includes pair in the message | LULUS |
| 35 | fucomCalculator.test | `fucomCalculator.test.js` | FUCOM accepts comparison equal to one and returns named weights | LULUS |
| 36 | fucomController.test | `fucomController.test.js` | FUCOM index renders active period and respondent data | LULUS |
| 37 | fucomController.test | `fucomController.test.js` | FUCOM save rejects duplicate criteria order before storing data | LULUS |
| 38 | fucomController.test | `fucomController.test.js` | FUCOM save validates input and stores ordered comparisons with the threshold | LULUS |
| 39 | fucomController.test | `fucomController.test.js` | FUCOM edit rejects when no saved respondent exists | LULUS |
| 40 | fucomController.test | `fucomController.test.js` | FUCOM delete removes respondent data when the period is unlocked | LULUS |
| 41 | fucomController.test | `fucomController.test.js` | FUCOM calculation stores consistent balanced weights | LULUS |
| 42 | fucomController.test | `fucomController.test.js` | FUCOM calculation rejects an extreme distribution below the 3 percent floor | LULUS |
| 43 | kartuAkunCache.test | `kartuAkunCache.test.js` | account card cache token is bound to its user and consumable once | LULUS |
| 44 | kartuAkunCache.test | `kartuAkunCache.test.js` | account card cache returns payload for matching user and then removes token | LULUS |
| 45 | kartuAkunCache.test | `kartuAkunCache.test.js` | account card cache returns null for an unknown token | LULUS |
| 46 | kartuCrypto.test | `kartuCrypto.test.js` | card crypto encrypts and decrypts text including Indonesian characters | LULUS |
| 47 | kartuCrypto.test | `kartuCrypto.test.js` | card crypto rejects malformed encrypted format | LULUS |
| 48 | kartuCrypto.test | `kartuCrypto.test.js` | card crypto rejects invalid IV and authentication tag sizes | LULUS |
| 49 | kartuCrypto.test | `kartuCrypto.test.js` | card crypto detects tampering with encrypted content | LULUS |
| 50 | laporanController.test | `laporanController.test.js` | report index shows empty state when no active period exists | LULUS |
| 51 | laporanController.test | `laporanController.test.js` | report index renders ranking and attaches calculated WSM/WPM details | LULUS |
| 52 | laporanController.test | `laporanController.test.js` | report index returns a server error when required ranking query fails | LULUS |
| 53 | laporanController.test | `laporanController.test.js` | PDF download redirects for missing period and empty ranking | LULUS |
| 54 | laporanController.test | `laporanController.test.js` | PDF download enriches ranking and passes active principal data to generator | LULUS |
| 55 | laporanController.test | `laporanController.test.js` | PDF download handles principal lookup failure and redirects on required query error | LULUS |
| 56 | lockHelper.test | `lockHelper.test.js` | lock helper delegates period final status to WASPAS model | LULUS |
| 57 | lockMiddleware.test | `lockMiddleware.test.js` | lock middleware continues when no active period exists | LULUS |
| 58 | lockMiddleware.test | `lockMiddleware.test.js` | lock middleware records active period when not locked | LULUS |
| 59 | lockMiddleware.test | `lockMiddleware.test.js` | lock middleware redirects a locked period to the route base with an error | LULUS |
| 60 | lockMiddleware.test | `lockMiddleware.test.js` | lock middleware returns server error when model lookup fails | LULUS |
| 61 | mailer.test | `mailer.test.js` | password reset mail sink stores escaped HTML in an isolated outbox | LULUS |
| 62 | mysqlSessionStore.test | `mysqlSessionStore.test.js` | MySQL session store persists, reloads, touches, and destroys a session | LULUS |
| 63 | mysqlSessionStore.test | `mysqlSessionStore.test.js` | MySQL session store does not return an expired session | LULUS |
| 64 | nilaiController.test | `nilaiController.test.js` | value entry rejects incomplete and duplicate criterion payloads before transaction | LULUS |
| 65 | nilaiController.test | `nilaiController.test.js` | value entry transaction validates ranges and saves valid scores | LULUS |
| 66 | nilaiController.test | `nilaiController.test.js` | value entry blocks changes when no active period or no students exist | LULUS |
| 67 | passwordSiswa.test | `passwordSiswa.test.js` | generated student password is eight characters and contains a letter and digit | LULUS |
| 68 | pengingatMailer.test | `pengingatMailer.test.js` | reminder mail builds and sends an escaped final-day message | LULUS |
| 69 | pengingatMailer.test | `pengingatMailer.test.js` | reminder mail omits link button when no application URL is supplied | LULUS |
| 70 | periodeController.test | `periodeController.test.js` | period creation enforces required values, minimum quota, and duplicate year | LULUS |
| 71 | periodeController.test | `periodeController.test.js` | period creation persists current school year, dates, and default criteria | LULUS |
| 72 | periodeController.test | `periodeController.test.js` | quota update blocks finalized FUCOM weights and saves an allowed quota | LULUS |
| 73 | periodeHelper.test | `periodeHelper.test.js` | periode helper treats a missing period as not started | LULUS |
| 74 | periodeHelper.test | `periodeHelper.test.js` | periode helper treats a period without start date as already usable | LULUS |
| 75 | periodeHelper.test | `periodeHelper.test.js` | periode helper recognizes a past start date | LULUS |
| 76 | periodeHelper.test | `periodeHelper.test.js` | periode helper recognizes a future start date | LULUS |
| 77 | periodeHelper.test | `periodeHelper.test.js` | periode helper formats a not-yet-started period message in Indonesian | LULUS |
| 78 | portalSiswaController.test | `portalSiswaController.test.js` | student form renders only for active and interested student and disables cache | LULUS |
| 79 | portalSiswaController.test | `portalSiswaController.test.js` | student form rejects an answer outside scale 1 to 5 and saves complete answers | LULUS |
| 80 | portalSiswaController.test | `portalSiswaController.test.js` | student agreement changes interest and invalidates existing ranking | LULUS |
| 81 | portalSiswaController.test | `portalSiswaController.test.js` | student password update rejects short and mismatched values | LULUS |
| 82 | portalSiswaController.test | `portalSiswaController.test.js` | student password update stores bcrypt hash and clears mandatory-change flag | LULUS |
| 83 | profileController.test | `profileController.test.js` | profile page renders current user data | LULUS |
| 84 | profileController.test | `profileController.test.js` | profile name update rejects blank name and trims valid name | LULUS |
| 85 | profileController.test | `profileController.test.js` | profile password update rejects wrong old password and confirmation mismatch | LULUS |
| 86 | profileController.test | `profileController.test.js` | profile password update hashes and stores a valid new password | LULUS |
| 87 | profileController.test | `profileController.test.js` | profile photo actions reject missing photo and missing existing photo | LULUS |
| 88 | routeRegistration.test | `routeRegistration.test.js` | route inventory includes 77 endpoints across all route groups | LULUS |
| 89 | safeJson.test | `safeJson.test.js` | safeJson escapes HTML script-breaking characters and line separators | LULUS |
| 90 | safeJson.test | `safeJson.test.js` | safeJson returns valid JSON for undefined values | LULUS |
| 91 | secondaryControllers.test | `secondaryControllers.test.js` | ranking page handles missing period and detail endpoint returns model data | LULUS |
| 92 | secondaryControllers.test | `secondaryControllers.test.js` | ranking page attaches WSM/WPM fields for an active period and returns HTTP 500 on query error | LULUS |
| 93 | secondaryControllers.test | `secondaryControllers.test.js` | history page filters completed closed periods, renders selected detail, and returns 404 for invalid period | LULUS |
| 94 | secondaryControllers.test | `secondaryControllers.test.js` | activity log passes optional filters and handles model error | LULUS |
| 95 | secondaryControllers.test | `secondaryControllers.test.js` | criteria create validates names and stores allowed criterion in active period | LULUS |
| 96 | secondaryControllers.test | `secondaryControllers.test.js` | criteria index renders active-period criteria and delete respects usage lock | LULUS |
| 97 | secondaryControllers.test | `secondaryControllers.test.js` | dashboard renders admin and operator empty-period summaries | LULUS |
| 98 | secondaryControllers.test | `secondaryControllers.test.js` | student account generation redirects when no active period and renders generated reset card | LULUS |
| 99 | secondaryControllers.test | `secondaryControllers.test.js` | student account card actions reject finalized results | LULUS |
| 100 | sessionTimeout.test | `sessionTimeout.test.js` | session status is active until idle or absolute duration is exceeded | LULUS |
| 101 | sessionTimeout.test | `sessionTimeout.test.js` | timeout messages distinguish absolute and idle expiry for staff | LULUS |
| 102 | sessionTimeout.test | `sessionTimeout.test.js` | student timeout middleware skips anonymous requests and sets no-cache headers | LULUS |
| 103 | sessionTimeout.test | `sessionTimeout.test.js` | student timeout middleware updates live activity and local timing data | LULUS |
| 104 | sessionTimeout.test | `sessionTimeout.test.js` | staff timeout middleware skips login and logout paths | LULUS |
| 105 | sessionTimeout.test | `sessionTimeout.test.js` | staff timeout middleware updates active staff session | LULUS |
| 106 | sessionTimeout.test | `sessionTimeout.test.js` | ping endpoint reports unauthenticated and active session status | LULUS |
| 107 | siswaController.test | `siswaController.test.js` | student create is blocked before FUCOM weights are final | LULUS |
| 108 | siswaController.test | `siswaController.test.js` | student create validates required gender and ten digit NISN | LULUS |
| 109 | siswaController.test | `siswaController.test.js` | student create rejects prohibited school level and duplicate NISN | LULUS |
| 110 | siswaController.test | `siswaController.test.js` | student create normalizes optional fields and invalidates old ranking | LULUS |
| 111 | siswaController.test | `siswaController.test.js` | student update refuses records outside the active period and accepts valid record | LULUS |
| 112 | siswaMiddleware.test | `siswaMiddleware.test.js` | student middleware redirects without a student session | LULUS |
| 113 | siswaMiddleware.test | `siswaMiddleware.test.js` | student middleware removes missing account session and redirects | LULUS |
| 114 | siswaMiddleware.test | `siswaMiddleware.test.js` | student middleware loads account and removes password from response locals | LULUS |
| 115 | siswaMiddleware.test | `siswaMiddleware.test.js` | student middleware reports lookup errors as HTTP 500 | LULUS |
| 116 | siswaMiddleware.test | `siswaMiddleware.test.js` | inactive student is restricted except on the permitted stage route | LULUS |
| 117 | siswaMiddleware.test | `siswaMiddleware.test.js` | student password change guard redirects until required password is changed | LULUS |
| 118 | temporaryAccessCode.test | `temporaryAccessCode.test.js` | temporary access codes are random URL-safe credentials | LULUS |
| 119 | userManagementController.test | `userManagementController.test.js` | account creation rejects missing fields and short passwords | LULUS |
| 120 | userManagementController.test | `userManagementController.test.js` | account creation validates Gmail address, NIP, and duplicate active account | LULUS |
| 121 | userManagementController.test | `userManagementController.test.js` | account creation persists valid operator account and logs activity | LULUS |
| 122 | userManagementController.test | `userManagementController.test.js` | account reset sets forced password change and records target account | LULUS |
| 123 | userManagementController.test | `userManagementController.test.js` | account update enforces role and changes password only when supplied | LULUS |
| 124 | userManagementController.test | `userManagementController.test.js` | account status toggle and delete delegate model actions | LULUS |
| 125 | waspasCalculator.test | `waspasCalculator.test.js` | WASPAS ranks the higher benefit value first | LULUS |
| 126 | waspasCalculator.test | `waspasCalculator.test.js` | WASPAS uses lambda 0.5 by default and combines WSM and WPM equally | LULUS |
| 127 | waspasCalculator.test | `waspasCalculator.test.js` | WASPAS accepts an explicit lambda override | LULUS |
| 128 | waspasCalculator.test | `waspasCalculator.test.js` | WASPAS normalizes cost criteria so the lower value ranks first | LULUS |
| 129 | waspasCalculator.test | `waspasCalculator.test.js` | equal scores are resolved by student ID and reported as a full tie | LULUS |
| 130 | waspasCalculator.test | `waspasCalculator.test.js` | missing values use the midpoint of the observed criterion range | LULUS |
| 131 | waspasCalculator.test | `waspasCalculator.test.js` | quota marker identifies a tie group that crosses the quota boundary | LULUS |
| 132 | waspasCalculator.test | `waspasCalculator.test.js` | empty input returns an empty ranking and no ties | LULUS |
| 133 | waspasController.test | `waspasController.test.js` | WASPAS index renders no-period state without querying ranking data | LULUS |
| 134 | waspasController.test | `waspasController.test.js` | WASPAS index provides calculated detail for a complete active period | LULUS |
| 135 | waspasController.test | `waspasController.test.js` | WASPAS calculate rejects finalized period | LULUS |
| 136 | waspasController.test | `waspasController.test.js` | WASPAS calculate rejects missing weights, students, quota excess, and incomplete values | LULUS |
| 137 | waspasController.test | `waspasController.test.js` | WASPAS calculate saves ranking and logs activity when data passes all gates | LULUS |
| 138 | waspasController.test | `waspasController.test.js` | WASPAS calculate maps finalization race to a specific user error | LULUS |
| 139 | waspasController.test | `waspasController.test.js` | WASPAS delete removes results when unlocked and refuses when finalized | LULUS |
| 140 | waspasController.test | `waspasController.test.js` | WASPAS finalization reports model failures and records successful finalization | LULUS |
| 141 | Registrasi route | `routeRegistration.test.js` | adminRoutes registers all 19 expected endpoints | LULUS |
| 142 | Registrasi route | `routeRegistration.test.js` | akunSiswaRoutes registers all 4 expected endpoints | LULUS |
| 143 | Registrasi route | `routeRegistration.test.js` | authRoutes registers all 7 expected endpoints | LULUS |
| 144 | Registrasi route | `routeRegistration.test.js` | kepsekRoutes registers all 5 expected endpoints | LULUS |
| 145 | Registrasi route | `routeRegistration.test.js` | operatorRoutes registers all 27 expected endpoints | LULUS |
| 146 | Registrasi route | `routeRegistration.test.js` | profileRoutes registers all 5 expected endpoints | LULUS |
| 147 | Registrasi route | `routeRegistration.test.js` | sesiRoutes registers all 1 expected endpoints | LULUS |
| 148 | Registrasi route | `routeRegistration.test.js` | siswaRoutes registers all 9 expected endpoints | LULUS |

**Rekap tabel:** 148 LULUS, 0 GAGAL, 0 SKIP, 0 dibatalkan.

## 4. Cakupan per file test

| File test | Jumlah case |
| --- | ---: |
| `authController.test.js` | 6 |
| `authMiddleware.test.js` | 5 |
| `autoTutupPeriode.test.js` | 2 |
| `bobotHelper.test.js` | 4 |
| `csrfProtection.test.js` | 4 |
| `fileSignatureMiddleware.test.js` | 6 |
| `fucomCalculator.test.js` | 8 |
| `fucomController.test.js` | 7 |
| `kartuAkunCache.test.js` | 3 |
| `kartuCrypto.test.js` | 4 |
| `laporanController.test.js` | 6 |
| `lockHelper.test.js` | 1 |
| `lockMiddleware.test.js` | 4 |
| `mailer.test.js` | 1 |
| `mysqlSessionStore.test.js` | 2 |
| `nilaiController.test.js` | 3 |
| `passwordSiswa.test.js` | 1 |
| `pengingatMailer.test.js` | 2 |
| `periodeController.test.js` | 3 |
| `periodeHelper.test.js` | 5 |
| `portalSiswaController.test.js` | 5 |
| `profileController.test.js` | 5 |
| `routeRegistration.test.js` | 9 |
| `safeJson.test.js` | 2 |
| `secondaryControllers.test.js` | 9 |
| `sessionTimeout.test.js` | 7 |
| `siswaController.test.js` | 5 |
| `siswaMiddleware.test.js` | 6 |
| `temporaryAccessCode.test.js` | 1 |
| `userManagementController.test.js` | 6 |
| `waspasCalculator.test.js` | 8 |
| `waspasController.test.js` | 8 |

## 5. Batas yang masih tersisa

Permintaan ‘uji semua’ sudah diperluas ke unit test untuk banyak controller dan alur bisnis, tetapi cakupan test bukan bukti semua jalur aplikasi telah dijalankan. Bagian berikut belum tervalidasi secara menyeluruh dalam lingkungan nyata:

- Query dan constraint semua model terhadap MySQL, transaksi riil, foreign key, isolasi, rollback, serta fixture relasional. `mysqlSessionStore` diuji dengan fake pool.
- Integrasi request nyata dari route melalui middleware/controller sampai model dan view untuk seluruh endpoint. Tes registrasi route hanya memastikan endpoint terdaftar; controller unit memakai mock.
- Semua cabang pada controller yang kompleks. Coverage total menunjukkan masih ada baris/cabang yang belum tersentuh; khususnya banyak jalur pada pengelolaan siswa, nilai, periode, serta dashboard.
- Rate limiter lintas worker/proses, reverse proxy, dan konfigurasi cookie saat production.
- Upload Excel/PDF dengan berkas fixture pada penyimpanan aplikasi nyata, render PDF end-to-end, email ke server SMTP nyata, serta pemanggilan scheduler sesuai waktu.
- Ranking pada dataset produksi yang disamarkan dan perbandingan independen dengan hasil referensi/manual.
- UI browser, aksesibilitas, dan alur end-to-end pengguna.

Untuk menguji bagian tersebut dibutuhkan environment test tersendiri (terutama database test, filesystem test, SMTP sink, browser runner, dan konfigurasi staging). Tanpa itu, test tidak boleh diarahkan ke data produksi dan hasilnya tidak dapat diklaim sebagai validasi produksi.

## 6. Kesimpulan

Pada eksekusi ini, 148 unit test yang tercantum lulus dan 0 gagal. Laporan ini mendokumentasikan seluruh test case yang saat ini tersedia di suite; laporan tidak menyatakan seluruh sistem telah diuji tuntas atau bebas bug. Hasil integrasi nyata dan cakupan yang tercantum pada Bagian 5 masih perlu dibuktikan terpisah.
