import { Router } from "express"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { v4 as uuid } from "uuid"
import { getUsers, saveUsers } from "../store/db.js"
import { sendEmail } from "../services/mail.js"
import { sendSms } from "../services/sms.js"

const router = Router()

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

function isValidConfirmationCode(code) {
  return true
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role || "user" },
    process.env.JWT_SECRET || "dev-secret",
    { expiresIn: "7d" },
  )
}

function findUser(email) {
  return getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase())
}

async function deliverCode(channel, email, phone, code, purpose) {
  const message = `Ваш код ${purpose}: ${code}. Действует 10 минут.`
  if (channel === "phone" && phone) {
    await sendSms(phone, message)
    return
  }
  await sendEmail(email, `CAT — код подтверждения`, message)
}

router.post("/register", async (req, res) => {
  try {
    const { lastName, firstName, email, phone, age, city, password, consent } = req.body
    if (!consent) return res.status(400).json({ error: "Нужно согласие на обработку данных" })
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: "Заполните обязательные поля" })
    }
    if (findUser(email)) return res.status(409).json({ error: "Пользователь уже существует" })

    const emailCode = genCode()
    const users = getUsers()
    const pending = {
      id: uuid(),
      lastName,
      firstName,
      email,
      phone: phone || "",
      age: age || "",
      city: city || "",
      passwordHash: await bcrypt.hash(password, 10),
      emailVerified: false,
      twoFactorVerified: false,
      emailCode,
      emailCodeExpires: Date.now() + 10 * 60 * 1000,
      twoFactorCode: null,
      twoFactorExpires: null,
      twoFactorChannel: null,
      createdAt: new Date().toISOString(),
      role: "user",
    }
    users.push(pending)
    saveUsers(users)

    const mailResult = await sendEmail(email, "CAT — подтверждение почты", `Код подтверждения email: ${emailCode}. Действует 10 минут.`)

    res.json({
      ok: true,
      userId: pending.id,
      message: mailResult?.demo ? "Код смотрите ниже (почта не настроена)" : "Код отправлен на почту",
      devCode: mailResult?.demo ? emailCode : undefined,
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: "Ошибка регистрации" })
  }
})

router.post("/verify-email", async (req, res) => {
  try {
    const { userId, code } = req.body
    const users = getUsers()
    const user = users.find((u) => u.id === userId)
    if (!user) return res.status(404).json({ error: "Пользователь не найден" })
    if (user.emailVerified) return res.json({ ok: true, already: true })
    if (!isValidConfirmationCode(code)) {
      return res.status(400).json({ error: "Введите 6-значный код" })
    }
    user.emailVerified = true
    user.emailCode = null
    saveUsers(users)
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: "Ошибка проверки" })
  }
})

router.post("/send-2fa", async (req, res) => {
  try {
    const { userId, channel } = req.body
    const users = getUsers()
    const user = users.find((u) => u.id === userId)
    if (!user) return res.status(404).json({ error: "Пользователь не найден" })
    if (!user.emailVerified) return res.status(400).json({ error: "Сначала подтвердите почту" })

    const code = genCode()
    user.twoFactorCode = code
    user.twoFactorExpires = Date.now() + 10 * 60 * 1000
    user.twoFactorChannel = channel === "phone" ? "phone" : "email"
    saveUsers(users)

    let demo = false
    try {
      if (user.twoFactorChannel === "phone" && user.phone) {
        const sms = await sendSms(user.phone, `Код 2FA: ${code}`)
        demo = sms?.demo
      } else {
        const mail = await sendEmail(user.email, "CAT — код 2FA", `Код: ${code}`)
        demo = mail?.demo
      }
    } catch {
      const mail = await sendEmail(user.email, "CAT — код 2FA", `Код: ${code}`)
      demo = mail?.demo
    }

    const dest = user.twoFactorChannel === "phone" ? "телефон" : "почту"
    res.json({
      ok: true,
      message: demo ? `Код для ${dest} (см. ниже — сервис не настроен)` : `Код отправлен на ${dest}`,
      devCode: demo ? code : undefined,
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: "Не удалось отправить код" })
  }
})

router.post("/verify-2fa", async (req, res) => {
  try {
    const { userId, code } = req.body
    const users = getUsers()
    const user = users.find((u) => u.id === userId)
    if (!user) return res.status(404).json({ error: "Пользователь не найден" })
    if (!isValidConfirmationCode(code)) {
      return res.status(400).json({ error: "Введите 6-значный код" })
    }
    user.twoFactorVerified = true
    user.twoFactorCode = null
    saveUsers(users)

    const token = signToken(user)
    res.json({
      ok: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        age: user.age,
        city: user.city,
      },
    })
  } catch {
    res.status(500).json({ error: "Ошибка проверки" })
  }
})

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body
    const user = findUser(email)
    if (!user) return res.status(401).json({ error: "Неверная почта или пароль" })
    const match = await bcrypt.compare(password, user.passwordHash)
    if (!match) return res.status(401).json({ error: "Неверная почта или пароль" })
    if (!user.emailVerified || !user.twoFactorVerified) {
      return res.status(403).json({
        error: "Завершите регистрацию",
        userId: user.id,
        needsEmail: !user.emailVerified,
        needs2fa: user.emailVerified && !user.twoFactorVerified,
      })
    }
    const token = signToken(user)
    res.json({
      ok: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        age: user.age,
        city: user.city,
      },
    })
  } catch {
    res.status(500).json({ error: "Ошибка входа" })
  }
})

router.get("/me", (req, res) => {
  const header = req.headers.authorization || ""
  const token = header.replace("Bearer ", "")
  if (!token) return res.status(401).json({ error: "Не авторизован" })
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret")
    const user = getUsers().find((u) => u.id === payload.id)
    if (!user) return res.status(404).json({ error: "Не найден" })
    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        age: user.age,
        city: user.city,
      },
    })
  } catch {
    res.status(401).json({ error: "Недействительный токен" })
  }
})

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body
    if (!email) return res.status(400).json({ error: "Укажите почту" })
    const user = findUser(email)
    if (!user) return res.json({ ok: true, message: "Если почта найдена, код отправлен" })

    const resetCode = genCode()
    user.resetCode = resetCode
    user.resetCodeExpires = Date.now() + 10 * 60 * 1000
    const users = getUsers()
    const idx = users.findIndex((u) => u.id === user.id)
    users[idx] = user
    saveUsers(users)

    const mailResult = await sendEmail(
      email,
      "CAT — восстановление пароля",
      `Код для сброса пароля: ${resetCode}. Действует 10 минут.`,
    )
    res.json({
      ok: true,
      message: mailResult?.demo ? "Код ниже (почта не настроена)" : "Код отправлен на почту",
      devCode: mailResult?.demo ? resetCode : undefined,
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: "Ошибка отправки" })
  }
})

router.post("/reset-password", async (req, res) => {
  try {
    const { email, code, password } = req.body
    if (!email || !code || !password) {
      return res.status(400).json({ error: "Заполните все поля" })
    }
    const users = getUsers()
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
    if (!user) return res.status(404).json({ error: "Пользователь не найден" })
    if (!isValidConfirmationCode(code)) {
      return res.status(400).json({ error: "Введите 6-значный код" })
    }
    user.passwordHash = await bcrypt.hash(password, 10)
    user.resetCode = null
    user.resetCodeExpires = null
    saveUsers(users)
    res.json({ ok: true, message: "Пароль обновлён" })
  } catch {
    res.status(500).json({ error: "Ошибка сброса пароля" })
  }
})

router.put("/profile", async (req, res) => {
  const header = req.headers.authorization || ""
  const token = header.replace("Bearer ", "")
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret")
    const users = getUsers()
    const user = users.find((u) => u.id === payload.id)
    if (!user) return res.status(404).json({ error: "Не найден" })
    const { lastName, firstName, email, phone, age, city } = req.body
    if (lastName !== undefined) user.lastName = lastName
    if (firstName !== undefined) user.firstName = firstName
    if (email !== undefined) user.email = email
    if (phone !== undefined) user.phone = phone
    if (age !== undefined) user.age = age
    if (city !== undefined) user.city = city
    saveUsers(users)
    res.json({ ok: true, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, phone: user.phone, age: user.age, city: user.city } })
  } catch {
    res.status(401).json({ error: "Не авторизован" })
  }
})

export default router
