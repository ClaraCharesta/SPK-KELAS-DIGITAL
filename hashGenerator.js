const bcrypt = require('bcrypt');

const password = process.argv[2];

if (!password) {
    process.stderr.write('Masukkan password sebagai argumen.\n');
    process.exit(1);
}

bcrypt.hash(password, 10).then(hash => {
    console.log('Hash password:', hash);
});
