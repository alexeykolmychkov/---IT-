import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

console.log("📧 Проверка SMTP настроек...");
console.log("SMTP_HOST:", process.env.SMTP_HOST);
console.log("SMTP_PORT:", process.env.SMTP_PORT);
console.log("SMTP_USER:", process.env.SMTP_USER);
console.log("SMTP_PASS длина:", process.env.SMTP_PASS ? process.env.SMTP_PASS.length : "НЕ ЗАДАН");

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

try {
    console.log("⏳ Отправка письма...");
    const info = await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: "a34036530@gmail.com",
        subject: "Тест",
        text: "Проверка"
    });
    console.log("✅ УСПЕХ! Письмо отправлено:", info.messageId);
} catch (error) {
    console.log("❌ ОШИБКА:", error.message);
}
