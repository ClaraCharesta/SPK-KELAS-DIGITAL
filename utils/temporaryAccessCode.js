const crypto = require('crypto');

function temporaryAccessCode() {
    return crypto.randomBytes(18).toString('base64url');
}

module.exports = temporaryAccessCode;
