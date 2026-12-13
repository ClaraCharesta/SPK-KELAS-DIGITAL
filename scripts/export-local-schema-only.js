require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const localHosts = new Set(['localhost', '127.0.0.1', '::1']);

async function main() {
    const host = String(process.env.DB_HOST || '').toLowerCase();
    if (!localHosts.has(host)) {
        throw new Error('Schema staging export is restricted to a local database host.');
    }

    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: Number(process.env.DB_PORT || 3306),
        connectTimeout: 5000
    });

    try {
        const [tables] = await connection.query('SHOW TABLES');
        const definitions = new Map();
        for (const row of tables) {
            const tableName = Object.values(row)[0];
            const [result] = await connection.query(`SHOW CREATE TABLE ${mysql.escapeId(tableName)}`);
            definitions.set(tableName, result[0]['Create Table'] + ';');
        }

        const tableOrder = [
            'users', 'periode_seleksi', 'siswa', 'kriteria', 'akun_siswa',
            'bobot_kriteria', 'hasil_waspas', 'log_aktivitas', 'nilai_siswa',
            'pengingat_periode', 'perbandingan_fucom'
        ];
        const orderedDefinitions = tableOrder
            .filter((tableName) => definitions.has(tableName))
            .map((tableName) => definitions.get(tableName));
        const unorderedTables = [...definitions.keys()].filter((tableName) => !tableOrder.includes(tableName));
        if (unorderedTables.length) {
            throw new Error(`Add missing tables to staging dependency order: ${unorderedTables.join(', ')}`);
        }

        const stagingDirectory = path.join(process.cwd(), '.staging');
        fs.mkdirSync(stagingDirectory, { recursive: true });
        fs.writeFileSync(
            path.join(stagingDirectory, 'schema.sql'),
            orderedDefinitions.join('\n\n') + '\n',
            { encoding: 'utf8', flag: 'wx' }
        );
        process.stdout.write(`Exported table definitions only for ${orderedDefinitions.length} tables. No table rows were read.\n`);
    } finally {
        await connection.end();
    }
}

main().catch((error) => {
    process.stderr.write(`Schema-only export failed: ${error.code || error.message}\n`);
    process.exitCode = 1;
});
