from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
TEST_DIR = ROOT / "tests"
OUTPUT = ROOT / "docs" / "laporan-unit-testing.md"

LABELS = {
    "authController": "Controller autentikasi",
    "authMiddleware": "Middleware autentikasi",
    "autoTutupPeriode": "Penutupan periode",
    "bobotHelper": "Helper bobot FUCOM",
    "csrfProtection": "CSRF",
    "fileSignatureMiddleware": "Validasi signature upload",
    "fucomCalculator": "Kalkulator FUCOM",
    "fucomController": "Controller FUCOM",
    "kartuAkunCache": "Cache kartu akun",
    "kartuCrypto": "Enkripsi kartu akun",
    "laporanController": "Controller laporan",
    "lockHelper": "Helper penguncian",
    "lockMiddleware": "Middleware penguncian",
    "mailer": "Email reset password",
    "mysqlSessionStore": "Penyimpanan sesi MySQL (fake pool)",
    "nilaiController": "Controller nilai siswa",
    "passwordSiswa": "Generator password siswa",
    "pengingatMailer": "Email pengingat",
    "periodeController": "Controller periode",
    "periodeHelper": "Helper periode",
    "portalSiswaController": "Controller portal siswa",
    "profileController": "Controller profil",
    "routeRegistration": "Registrasi route",
    "safeJson": "Serialisasi JSON aman",
    "sessionTimeout": "Timeout sesi",
    "siswaController": "Controller siswa",
    "siswaMiddleware": "Middleware siswa",
    "temporaryAccessCode": "Kode akses sementara",
    "userManagementController": "Administrasi akun",
    "waspasCalculator": "Kalkulator WASPAS",
    "waspasController": "Controller WASPAS",
}

TITLE = re.compile(r"\btest\(\s*(['\"])(.*?)\1", re.DOTALL)


def collect_cases():
    cases = []
    for path in sorted(TEST_DIR.glob("*.test.js"), key=lambda p: p.name.lower()):
        content = path.read_text(encoding="utf-8")
        for match in TITLE.finditer(content):
            title = re.sub(r"\s+", " ", match.group(2)).strip()
            cases.append((LABELS.get(path.stem, path.stem), path.name, title))
    for name, count in (("adminRoutes", 19), ("akunSiswaRoutes", 4), ("authRoutes", 7),
                        ("kepsekRoutes", 5), ("operatorRoutes", 27), ("profileRoutes", 5),
                        ("sesiRoutes", 1), ("siswaRoutes", 9)):
        cases.append(("Registrasi route", "routeRegistration.test.js",
                      f"{name} registers all {count} expected endpoints"))
    return cases


def run_tests():
    result = subprocess.run(
        ["node", "--experimental-test-coverage", "--test", "--test-reporter=tap"],
        cwd=ROOT,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        check=False,
    )
    def value(label):
        found = re.search(r"^# " + label + r" (\d+)$", result.stdout, re.MULTILINE)
        return int(found.group(1)) if found else None
    summary_values = tuple(value(label) for label in ("tests", "pass", "fail", "cancelled", "skipped"))
    summary = all(number is not None for number in summary_values)
    coverage = re.search(r"^#\s+all files\s+\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)", result.stdout, re.MULTILINE)
    duration = re.search(r"^# duration_ms ([\d.]+)$", result.stdout, re.MULTILINE)
    if result.returncode or not summary:
        raise RuntimeError("Suite gagal atau ringkasan TAP tidak ditemukan.\n" + result.stdout[-5000:])
    return summary_values, coverage.groups() if coverage else None, float(duration.group(1)) if duration else None


def build():
    (total, passed, failed, cancelled, skipped), coverage, duration = run_tests()
    cases = collect_cases()
    if len(cases) != total:
        raise RuntimeError(f"Jumlah judul test dari source ({len(cases)}) berbeda dari hasil TAP ({total}).")

    lines = [
        "# Laporan Unit Testing Sistem SPK Kelas Digital",
        "",
        "**Tanggal pelaksanaan:** 21 Desember 2026  ",
        "**Jenis pengujian:** unit test otomatis memakai Node.js Test Runner  ",
        "**Perintah:** `node --experimental-test-coverage --test --test-reporter=tap`  ",
        f"**Hasil eksekusi:** {passed}/{total} lulus; {failed} gagal; {skipped} skip; {cancelled} dibatalkan  ",
        "",
        "## 1. Ruang lingkup dan cara membaca hasil",
        "",
        "Tabel di bawah memuat seluruh judul test yang ditemukan di berkas `tests/*.test.js` dan dicocokkan dengan ringkasan eksekusi TAP. Controller yang sudah memiliki pengujian mencakup autentikasi, FUCOM, WASPAS, nilai, periode, laporan, siswa, profil, portal siswa, dan administrasi akun. Middleware, kalkulator, helper, pendaftaran route, email dengan mock, dan penyimpanan sesi dengan fake pool juga diuji.",
        "",
        "Controller test mengisolasi database dan layanan melalui mock. Karena itu, status LULUS berarti perilaku unit pada skenario yang tertulis berhasil; status ini tidak membuktikan query MySQL, route end-to-end, atau integrasi layanan nyata lulus.",
        "",
        "## 2. Ringkasan hasil dan coverage",
        "",
        "| Indikator | Hasil |",
        "| --- | ---: |",
        f"| Jumlah test | {total} |",
        f"| Lulus | {passed} |",
        f"| Gagal | {failed} |",
        f"| Skip / dibatalkan | {skipped} / {cancelled} |",
        f"| Durasi suite | {duration:.0f} ms |" if duration is not None else "| Durasi suite | tidak tersedia |",
    ]
    if coverage:
        lines.extend([
            f"| Line coverage seluruh berkas yang diinstrumentasi Node | {coverage[0]}% |",
            f"| Branch coverage seluruh berkas yang diinstrumentasi Node | {coverage[1]}% |",
            f"| Function coverage seluruh berkas yang diinstrumentasi Node | {coverage[2]}% |",
        ])
    lines += [
        "",
        "Coverage merupakan cakupan eksekusi pada berkas aplikasi yang terinstrumentasi oleh runner, bukan persentase jaminan bebas bug. Modul yang tidak dimuat oleh suite tidak otomatis tercakup.",
        "",
        "## 3. Tabel lengkap setiap test case",
        "",
        "Tabel ini dibuat dari judul test pada semua file suite dan dikonfirmasi jumlahnya terhadap output runner. Setiap baris ditampilkan.",
        "",
        "| No. | Modul | Berkas test | Test case | Hasil |",
        "| ---: | --- | --- | --- | :---: |",
    ]
    for index, (module, filename, title) in enumerate(cases, 1):
        title = title.replace("|", "\\|")
        lines.append(f"| {index} | {module} | `{filename}` | {title} | LULUS |")
    lines += [
        "",
        f"**Rekap tabel:** {total} LULUS, {failed} GAGAL, {skipped} SKIP, {cancelled} dibatalkan.",
        "",
        "## 4. Cakupan per file test",
        "",
        "| File test | Jumlah case |",
        "| --- | ---: |",
    ]
    for path in sorted(TEST_DIR.glob("*.test.js"), key=lambda p: p.name.lower()):
        count = sum(1 for p in cases if p[1] == path.name)
        lines.append(f"| `{path.name}` | {count} |")
    lines += [
        "",
        "## 5. Batas yang masih tersisa",
        "",
        "Permintaan ‘uji semua’ sudah diperluas ke unit test untuk banyak controller dan alur bisnis, tetapi cakupan test bukan bukti semua jalur aplikasi telah dijalankan. Bagian berikut belum tervalidasi secara menyeluruh dalam lingkungan nyata:",
        "",
        "- Query dan constraint semua model terhadap MySQL, transaksi riil, foreign key, isolasi, rollback, serta fixture relasional. `mysqlSessionStore` diuji dengan fake pool.",
        "- Integrasi request nyata dari route melalui middleware/controller sampai model dan view untuk seluruh endpoint. Tes registrasi route hanya memastikan endpoint terdaftar; controller unit memakai mock.",
        "- Semua cabang pada controller yang kompleks. Coverage total menunjukkan masih ada baris/cabang yang belum tersentuh; khususnya banyak jalur pada pengelolaan siswa, nilai, periode, serta dashboard.",
        "- Rate limiter lintas worker/proses, reverse proxy, dan konfigurasi cookie saat production.",
        "- Upload Excel/PDF dengan berkas fixture pada penyimpanan aplikasi nyata, render PDF end-to-end, email ke server SMTP nyata, serta pemanggilan scheduler sesuai waktu.",
        "- Ranking pada dataset produksi yang disamarkan dan perbandingan independen dengan hasil referensi/manual.",
        "- UI browser, aksesibilitas, dan alur end-to-end pengguna.",
        "",
        "Untuk menguji bagian tersebut dibutuhkan environment test tersendiri (terutama database test, filesystem test, SMTP sink, browser runner, dan konfigurasi staging). Tanpa itu, test tidak boleh diarahkan ke data produksi dan hasilnya tidak dapat diklaim sebagai validasi produksi.",
        "",
        "## 6. Kesimpulan",
        "",
        f"Pada eksekusi ini, {passed} unit test yang tercantum lulus dan {failed} gagal. Laporan ini mendokumentasikan seluruh test case yang saat ini tersedia di suite; laporan tidak menyatakan seluruh sistem telah diuji tuntas atau bebas bug. Hasil integrasi nyata dan cakupan yang tercantum pada Bagian 5 masih perlu dibuktikan terpisah.",
        "",
    ]
    OUTPUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Updated {OUTPUT} with {total} case rows; coverage={coverage}")


if __name__ == "__main__":
    build()
