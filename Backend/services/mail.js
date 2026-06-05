import nodemailer from "nodemailer"

let transporter = null

function getTransporter() {
  if (transporter) return transporter
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  return transporter
}

export async function sendEmail(to, subject, text) {
  const transport = getTransporter()
  const from = process.env.SMTP_FROM || process.env.SMTP_USER

  if (!transport) {
    console.log(`[EMAIL не настроен] Кому: ${to}\nТема: ${subject}\n${text}`)
    return { ok: true, demo: true }
  }

  await transport.sendMail({ from, to, subject, text })
  return { ok: true, demo: false }
}

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
}
