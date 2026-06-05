import nodemailer from "nodemailer";

async function testEmail() {
    console.log("📧 Тест отправки...");
    
    const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        auth: {
            user: "a34036530@gmail.com",
            pass: "uoelfzibauccnmdp"
        }
    });

    try {
        const info = await transporter.sendMail({
            from: "CAT Platform <a34036530@gmail.com>",
            to: "a34036530@gmail.com",
            subject: "Тест",
            text: "Проверка связи"
        });
        console.log("✅ Письмо отправлено!", info.messageId);
    } catch(error) {
        console.log("❌ Ошибка:", error.message);
    }
}

testEmail();