import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

export async function sendVerificationEmail(email, code) {
    console.log(`📧 Отправка кода ${code} на ${email}`);
    
    try {
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM,
            to: email,
            subject: 'Код подтверждения CAT Platform',
            html: `
                <h1>Ваш код подтверждения</h1>
                <p>Код для завершения регистрации: <strong style="font-size: 24px;">${code}</strong></p>
                <p>Код действителен в течение 5 минут.</p>
                <p>Если вы не запрашивали код, просто проигнорируйте это письмо.</p>
            `
        });
        console.log(`✅ Код отправлен на ${email}`);
        return { success: true };
    } catch (error) {
        console.error('❌ Ошибка отправки:', error.message);
        return { success: false, error: error.message };
    }
}

// ДОБАВЬ ЭТУ ФУНКЦИЮ:
export function isEmailConfigured() {
    return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}