import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "../context/ThemeContext.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import { api } from "../api/client.js"
import { APP_LOGO_SRC } from "../assets/branding.js"
import "./verify-pages.css"

export function Verify2FAPage() {
  const { state } = useLocation()
  const userId = state?.userId || sessionStorage.getItem("pendingUserId")
  const [channel, setChannel] = useState("email")
  const [code, setCode] = useState("")
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")
  const [devCode, setDevCode] = useState("")
  const navigate = useNavigate()
  const { loginSession } = useAuth()
  const { dark, toggle } = useTheme()

  const sendCode = async () => {
    setError("")
    setInfo("")
    if (!userId) {
      setError("Сессия подтверждения не найдена. Пройдите вход заново.")
      return
    }
    try {
      const data = await api.send2fa({ userId, channel })
      setSent(true)
      setInfo(data.message)
      if (data.devCode) setDevCode(data.devCode)
    } catch (err) {
      setError(err.message)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    if (code.length !== 6) {
      setError("Введите 6-значный код")
      return
    }
    try {
      const data = await api.verify2fa({ userId, code })
      sessionStorage.removeItem("pendingUserId")
      loginSession(data.token, data.user)
      navigate("/dashboard/cases")
    } catch (err) {
      setError(err.message)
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
          <form className="verify-panel__form verify-form--2fa" onSubmit={submit}>
            <h1>Двухфакторная аутентификация</h1>
            <p className="verify-hint">Выберите, куда отправить код</p>
            <div className="verify-channel">
              <button type="button" className={channel === "email" ? "is-active" : ""} onClick={() => setChannel("email")}>
                На почту
              </button>
              <button type="button" className={channel === "phone" ? "is-active" : ""} onClick={() => setChannel("phone")}>
                На телефон
              </button>
            </div>
            <button type="button" className="auth-submit verify-send-btn" onClick={sendCode}>
              Отправить код
            </button>
            {info && <p className="verify-info">{info}</p>}
            {devCode && (
              <p className="verify-dev-code">
                Код: <strong>{devCode}</strong>
              </p>
            )}
            {error && <div className="auth-error">{error}</div>}
            {sent && (
              <>
                <input
                  className="verify-code-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  inputMode="numeric"
                />
                <button type="submit" className="auth-submit">Войти в аккаунт</button>
              </>
            )}
          </form>
        </div>
        <img src="/images/cat-commander.png" alt="" className="verify-cat" />
      </div>
    </div>
  )
}
