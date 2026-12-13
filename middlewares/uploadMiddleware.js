const multer = require('multer');
const crypto = require('crypto');
const path = require('path');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../temp_uploads'));
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase());
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 20,
        parts: 21,
        fieldNestingDepth: 1,
        fieldArrayIndexLimit: 10
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.xlsx', '.xls'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Hanya file Excel (.xlsx atau .xls) yang diizinkan.'));
        }
    }
});

module.exports = upload;
