const fs = require('fs/promises');
const path = require('path');

const SIGNATURES = {
    '.xlsx': (header) => header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04,
    '.xls': (header) => header.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
    '.png': (header) => header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    '.jpg': (header) => header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff,
    '.jpeg': (header) => header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
};

function validateFileSignature(req, res, next) {
    if (!req.file) return next();

    const extension = path.extname(req.file.originalname).toLowerCase();
    const isValid = SIGNATURES[extension];
    if (!isValid) return rejectUpload(req, res);

    fs.open(req.file.path, 'r')
        .then(async (handle) => {
            try {
                const header = Buffer.alloc(8);
                const { bytesRead } = await handle.read(header, 0, header.length, 0);
                return isValid(header.subarray(0, bytesRead));
            } finally {
                await handle.close();
            }
        })
        .then((valid) => valid ? next() : rejectUpload(req, res))
        .catch(next);
}

function rejectUpload(req, res) {
    if (req.file && req.file.path) {
        fs.unlink(req.file.path).catch(() => {});
    }
    return res.status(415).send('Isi file tidak sesuai dengan format yang diizinkan.');
}

module.exports = validateFileSignature;
