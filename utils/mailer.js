const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}

const transporter = process.env.NODE_ENV === 'test' && process.env.STAGE_MAIL_SINK === 'true'
    ? {
        async sendMail(mailOptions) {
            const directory = path.join(process.cwd(), '.staging', 'mail-outbox');
            fs.mkdirSync(directory, { recursive: true });
            const filename = `${Date.now()}-${require('crypto').randomBytes(6).toString('hex')}.json`;
            fs.writeFileSync(path.join(directory, filename), JSON.stringify(mailOptions), { flag: 'wx' });
            return { messageId: filename, accepted: [mailOptions.to] };
        }
    }
    : nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

async function sendDefaultPasswordEmail(toEmail, namaUser, passwordBaru) {
    const mailOptions = {
        from: `"SPK Kelas Digital SMAN 12 Padang" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: 'Password Akun Telah Direset',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
                <h2 style="color:#0b2545;">Password Akun Direset</h2>
                <p>Halo <strong>${escapeHtml(namaUser)}</strong>,</p>
                <p>Kami menerima permintaan untuk mereset password akun kamu di sistem SPK Kelas Digital SMAN 12 Padang. Kode akses sementara acak akun kamu adalah:</p>
                <p style="text-align:center; margin: 25px 0;">
                    <span style="display:inline-block; background:#f4f7fb; color:#0b2545; padding:12px 24px; border-radius:6px; font-weight:bold; font-size:18px; letter-spacing:1px;">
                        ${passwordBaru}
                    </span>
                </p>
                <p>Masukkan kode ini sebagai password saat login. Kode berlaku sampai password baru berhasil dibuat. Setelah masuk, ikuti panel <strong>Wajib Ganti Password</strong> pada dashboard sebelum melanjutkan.</p>
                <p style="margin-top:30px; font-size:12px; color:#999;">
                    Jika kamu tidak merasa meminta reset password, segera hubungi Admin karena ada kemungkinan orang lain mencoba mengakses akun kamu.
                </p>
            </div>
        `
    };

    await transporter.sendMail(mailOptions);
}

module.exports = { sendDefaultPasswordEmail };
