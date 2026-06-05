import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import publicRoutes from "./routes/public.js";
import teamsRoutes from "./routes/teams.js";
import { isEmailConfigured } from "./services/mail.js";
import { isSmsConfigured } from "./services/sms.js";
import { sendVerificationEmail } from "./services/emailService.js";
import { saveCode, verifyCode, deleteCode } from "./services/codeStore.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    emailConfigured: isEmailConfigured(),
    smsConfigured: isSmsConfigured(),
  });
});

// Роуты для кода подтверждения
app.post('/api/send-code', async (req, res) => {
    const { email } = req.body;
    
    console.log('📧 Запрос на отправку кода для:', email);
    
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ 
            success: false, 
            message: 'Введите корректный email адрес' 
        });
    }
    
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    console.log(`🔑 Сгенерирован код: ${code}`);
    
    saveCode(email, code);
    const result = await sendVerificationEmail(email, code);
    
    if (result.success) {
        res.json({ success: true, message: 'Код отправлен на почту' });
    } else {
        deleteCode(email);
        res.status(500).json({ success: false, message: 'Ошибка отправки: ' + result.error });
    }
});

app.post('/api/verify-code', (req, res) => {
    const { email, code } = req.body;
    console.log('🔍 Проверка кода для:', email);
    const result = verifyCode(email, code);
    res.json(result);
});

app.post('/api/resend-code', async (req, res) => {
    const { email } = req.body;
    console.log('🔄 Повторная отправка кода для:', email);
    
    deleteCode(email);
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    saveCode(email, newCode);
    const result = await sendVerificationEmail(email, newCode);
    
    if (result.success) {
        res.json({ success: true, message: 'Новый код отправлен' });
    } else {
        deleteCode(email);
        res.status(500).json({ success: false, message: 'Ошибка отправки' });
    }
});

// Существующие роуты
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/teams", teamsRoutes);
app.use("/api", publicRoutes);

app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
  if (!isEmailConfigured()) console.log("⚠️ SMTP не настроен — коды выводятся в консоль");
  if (!isSmsConfigured()) console.log("⚠️ SMS.ru не настроен — SMS выводятся в консоль");
});