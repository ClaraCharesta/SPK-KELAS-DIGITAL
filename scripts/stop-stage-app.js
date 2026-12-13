const fs = require('fs');
const path = require('path');

const pidFile = path.join(__dirname, '..', '.staging', 'app-stage.pid');
if (!fs.existsSync(pidFile)) {
    process.stdout.write('No staging app PID file was found.\n');
    process.exit(0);
}

const pid = Number(fs.readFileSync(pidFile, 'utf8'));
if (!Number.isInteger(pid) || pid < 1) throw new Error('Invalid staging app PID file.');

try {
    process.kill(pid);
    process.stdout.write(`Stopped staging app process ${pid}.\n`);
} catch (error) {
    if (error.code !== 'ESRCH') throw error;
    process.stdout.write(`Staging app process ${pid} was already stopped.\n`);
}

fs.unlinkSync(pidFile);
