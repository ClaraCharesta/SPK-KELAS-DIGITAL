const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const DATABASE = {
    host: '127.0.0.1',
    port: 3307,
    user: 'root',
    password: '',
    database: 'spk_stage',
    connectionLimit: 5
};

const TEST_USERS = [
    { nama: 'Stage Admin', username: 'stage_admin', email: 'stage-admin@example.invalid', role: 'admin', password: 'Stage-Admin-123' },
    { nama: 'Stage Operator', username: 'stage_operator', email: 'stage-operator@example.invalid', role: 'operator', password: 'Stage-Operator-123' },
    { nama: 'Stage Kepala Sekolah', username: 'stage_kepsek', email: 'stage-kepsek@example.invalid', nip: '198501012010011001', role: 'kepsek', password: 'Stage-Kepsek-123' }
];

async function main() {
    const db = await mysql.createPool(DATABASE);
    const passwordHashes = await Promise.all(TEST_USERS.map((user) => bcrypt.hash(user.password, 10)));

    try {
        await db.query(`CREATE TABLE IF NOT EXISTS app_sessions (
            session_id VARCHAR(128) NOT NULL PRIMARY KEY,
            expires_at BIGINT UNSIGNED NOT NULL,
            session_data MEDIUMTEXT NOT NULL,
            INDEX idx_app_sessions_expires (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
        await db.query('SET FOREIGN_KEY_CHECKS = 0');
        await db.query('TRUNCATE TABLE app_sessions');
        await db.query('TRUNCATE TABLE pengingat_periode');
        await db.query('TRUNCATE TABLE nilai_siswa');
        await db.query('TRUNCATE TABLE hasil_waspas');
        await db.query('TRUNCATE TABLE bobot_kriteria');
        await db.query('TRUNCATE TABLE perbandingan_fucom');
        await db.query('TRUNCATE TABLE akun_siswa');
        await db.query('TRUNCATE TABLE log_aktivitas');
        await db.query('TRUNCATE TABLE kriteria');
        await db.query('TRUNCATE TABLE siswa');
        await db.query('TRUNCATE TABLE periode_seleksi');
        await db.query('TRUNCATE TABLE users');
        await db.query('SET FOREIGN_KEY_CHECKS = 1');

        const startYear = new Date().getFullYear();
        const [periodResult] = await db.query(
            `INSERT INTO periode_seleksi
                (tahun_ajaran, kuota_kelas_digital, status_periode, tanggal_mulai, tanggal_selesai)
             VALUES (?, 50, 'aktif', DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 365 DAY))`,
            [`${startYear}/${startYear + 1}`]
        );
        const periodId = periodResult.insertId;

        for (let index = 0; index < TEST_USERS.length; index++) {
            const user = TEST_USERS[index];
            await db.query(
                `INSERT INTO users
                    (nama, username, email, nip, password, role, status_aktif, last_login, wajib_ganti_password)
                 VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), 0)`,
                [user.nama, user.username, user.email, user.nip || null, passwordHashes[index], user.role]
            );
        }

        const criteria = [
            ['Minat Belajar Teknologi', 'benefit'],
            ['Kesiapan Perangkat', 'benefit'],
            ['Kondisi Ekonomi', 'cost']
        ];
        const [criterionResult] = await db.query(
            'INSERT INTO kriteria (id_periode, nama_kriteria, jenis) VALUES ?',
            [criteria.map(([name, type]) => [periodId, name, type])]
        );
        const firstCriterionId = criterionResult.insertId;
        await db.query(
            'INSERT INTO bobot_kriteria (id_kriteria, id_periode, nilai_bobot, nilai_dfc) VALUES ?',
            [[
                [firstCriterionId, periodId, 0.5, 0.01],
                [firstCriterionId + 1, periodId, 0.3, 0.01],
                [firstCriterionId + 2, periodId, 0.2, 0.01]
            ]]
        );

        const students = Array.from({ length: 200 }, (_, index) => [
            periodId,
            `STG${String(index + 1).padStart(7, '0')}`,
            `Siswa Uji ${String(index + 1).padStart(3, '0')}`,
            index % 2 === 0 ? 'L' : 'P',
            'Sekolah Uji',
            'Guru Uji',
            'Wiraswasta Uji',
            index % 5 === 0 ? 1 : 0
        ]);
        const [studentResult] = await db.query(
            `INSERT INTO siswa
                (id_periode, nisn, nama, jenis_kelamin, sekolah_asal, pekerjaan_ayah, pekerjaan_ibu, status_pip_pkh)
             VALUES ?`,
            [students]
        );

        const studentIds = Array.from({ length: students.length }, (_, index) => studentResult.insertId + index);
        const studentPasswordHash = await bcrypt.hash('Stage-Siswa-123', 10);
        await db.query(
            `INSERT INTO akun_siswa (id_siswa, username, password, wajib_ganti_password, status_minat)
             VALUES ?`,
            [studentIds.map((id, index) => [id, students[index][1], studentPasswordHash, 0, index < 150 ? 'berminat' : 'belum_respon'])]
        );

        const scores = [];
        for (let index = 0; index < 150; index++) {
            for (let offset = 0; offset < criteria.length; offset++) {
                scores.push([studentIds[index], firstCriterionId + offset, 1 + ((index + offset) % 5)]);
            }
        }
        await db.query('INSERT INTO nilai_siswa (id_siswa, id_kriteria, nilai_mentah) VALUES ?', [scores]);

        process.stdout.write('Staging seeded with 3 staff users, 1 active period, 3 criteria, and 200 synthetic students.\n');
    } finally {
        await db.end();
    }
}

main().catch((error) => {
    process.stderr.write(`Staging seed failed: ${error.code || error.message}\n`);
    process.exitCode = 1;
});
