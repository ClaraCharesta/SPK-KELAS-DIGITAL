const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const workspace = path.resolve(__dirname, '..');
const stagingDir = path.join(workspace, '.staging');
fs.mkdirSync(stagingDir, { recursive: true });

const env = {
    ...process.env,
    DB_HOST: '127.0.0.1',
    DB_PORT: '3307',
    DB_USER: 'root',
    DB_PASSWORD: '',
    DB_NAME: 'spk_stage',
    PORT: '3100',
    NODE_ENV: 'test',
    SESSION_SECRET: 'stage-only-not-a-production-secret-1234567890',
    EMAIL_USER: 'stage@example.invalid',
    EMAIL_PASS: 'stage-only-invalid',
    STAGE_MAIL_SINK: 'true',
    APP_URL: 'http://127.0.0.1:3100',
    DISABLE_SCHEDULED_JOBS: 'true'
};

const output = fs.openSync(path.join(stagingDir, 'app-stage.log'), 'a');
const child = spawn(process.execPath, ['app.js'], {
    cwd: workspace,
    env,
    detached: true,
    windowsHide: true,
    stdio: ['ignore', output, output]
});

child.on('error', (error) => {
    fs.closeSync(output);
    process.stderr.write(`Could not start staging app: ${error.message}\n`);
    process.exitCode = 1;
});

child.unref();
fs.writeFileSync(path.join(stagingDir, 'app-stage.pid'), String(child.pid), 'utf8');
process.stdout.write(`Started isolated staging app with PID ${child.pid} on port 3100.\n`);
