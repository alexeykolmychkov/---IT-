import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useTheme } from "../context/ThemeContext.jsx"
import { Moon, Sun } from "lucide-react"
import { api, local } from "../api/client.js"
import { APP_LOGO_SRC } from "../assets/branding.js"
import "./verify-pages.css"

export function VerifyEmailPage() {
  const { state } = useLocation()
  const userId = state?.userId || sessionStorage.getItem("pendingUserId")
  const email = state?.email || ""
  const devCode = state?.devCode || local.getPendingDevCode()?.emailCode
  const sentMessage = state?.message || ""
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [resendLoading, setResendLoading] = useState(false)
  const navigate = useNavigate()
  const { dark, toggle } = useTheme()

  if (userId) sessionStorage.setItem("pendingUserId", userId)

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    if (!userId) {
      setError("Сессия подтверждения не найдена. Пройдите регистрацию заново.")
      return
    }
    if (code.length !== 6) {
      setError("Введите 6-значный код")
      return
    }
    try {
      await api.verifyEmail({ userId, code })
      navigate("/verify-2fa", { state: { userId, email } })
    } catch (err) {
      setError(err.message)
    }
  }

  const resend = async () => {
    setError("")
    if (!userId) {
      setError("Сессия подтверждения не найдена. Пройдите регистрацию заново.")
      return
    }
    try {
      setResendLoading(true)
      const data = await local.sendEmailCode({ userId })
      // Перерендерим страницу, чтобы devCode подтянулся из sessionStorage
      setCode("")
      setError("")
      // eslint-disable-next-line no-unused-vars
      const _ = data
      // sentMessage берется из state, поэтому просто обновим подсказку через повторный ререндер
      setResendLoading(false)
    } catch (e) {
      setResendLoading(false)
      setError(e?.message || "Не удалось отправить код")
    }
  }

  return (
    <div className={`verify-page ${dark ? "theme-dark" : "theme-light"}`}>
      <div className="verify-topbar">
        <img src={APP_LOGO_SRC} alt="CAT logo" className="verify-brand-logo" />
        <button type="button" className="auth-theme-btn" onClick={toggle}>
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="verify-layout">
        <div className="verify-panel">
          <form className="verify-panel__form" onSubmit={submit}>
            <h1>Введите код подтверждения</h1>
            {email && <p className="verify-hint">Код отправлен на {email}</p>}
            {sentMessage && <p className="verify-hint">{sentMessage}</p>}
            {devCode && (
              <p className="verify-dev-code">
                Код для проверки: <strong>{devCode}</strong>
                <span className="verify-dev-note"> (если почта не настроена)</span>
              </p>
            )}
            <button
              type="button"
              className="auth-submit"
              style={{ background: "transparent", borderColor: "rgba(255,255,255,0.35)" }}
              onClick={resend}
              disabled={resendLoading}
            >
              {resendLoading ? "Отправка..." : "Отправить код на почту еще раз"}
            </button>
            {error && <div className="auth-error">{error}</div>}
            <input
              className="verify-code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              inputMode="numeric"
            />
            <button type="submit" className="auth-submit">Подтвердить</button>
          </form>
        </div>
        <img src="/images/cat-commander.png" alt="" className="verify-cat" />
      </div>
    </div>
  )
}
