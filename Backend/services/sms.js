export async function sendSms(phone, text) {
  const apiId = process.env.SMS_RU_API_ID
  const normalized = phone.replace(/\D/g, "")

  if (!apiId) {
    console.log(`[SMS не настроен] ${phone}: ${text}`)
    return { ok: true, demo: true }
  }

  const params = new URLSearchParams({
    api_id: apiId,
    to: normalized.startsWith("7") ? normalized : `7${normalized.slice(-10)}`,
    msg: text,
    json: "1",
  })

  const response = await fetch(`https://sms.ru/sms/send?${params}`)
  const data = await response.json()

  if (data.status === "OK" || data.status_code === 100) {
    return { ok: true, demo: false }
  }

  throw new Error(data.status_text || "Ошибка отправки SMS")
}

export function isSmsConfigured() {
  return Boolean(process.env.SMS_RU_API_ID)
}
