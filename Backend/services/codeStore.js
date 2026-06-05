// Временное хранилище кодов (в продакшене используй БД)
const codes = new Map();

export const saveCode = (email, code) => {
    codes.set(email, {
        code: code,
        expiresAt: Date.now() + 5 * 60 * 1000 // 5 минут
    });
    console.log(`💾 Код сохранен для ${email}`);
};

export const verifyCode = (email, userCode) => {
    const record = codes.get(email);
    
    if (!record) {
        console.log(`❌ Код не найден для ${email}`);
        return { success: false, message: 'Код не найден. Запросите новый.' };
    }
    
    if (Date.now() > record.expiresAt) {
        console.log(`⏰ Код истек для ${email}`);
        codes.delete(email);
        return { success: false, message: 'Код истек. Запросите новый.' };
    }
    
    if (record.code !== userCode) {
        console.log(`❌ Неверный код для ${email}`);
        return { success: false, message: 'Неверный код. Попробуйте снова.' };
    }
    
    console.log(`✅ Код подтвержден для ${email}`);
    codes.delete(email);
    return { success: true, message: 'Email успешно подтвержден' };
};

export const deleteCode = (email) => {
    codes.delete(email);
};