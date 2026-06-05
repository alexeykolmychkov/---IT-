import { useState } from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { AuthShell, PasswordField } from "../components/auth/AuthShell.jsx"
import { api } from "../api/client.js"
import { local } from "../api/client.js"

export function ResetPasswordPage() {
  const { state } = useLocation()
  const [emailInput, setEmailInput] = useState(state?.email || "")
  const email = state?.email || emailInput
  const devCodeFromState = state?.devCode
  const pending = local.getPendingDevCode()
  const devCode = devCodeFromState || (pending?.type === "reset" ? pending.resetCode : "")

  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState("")
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    if (password !== confirm) {
      setError("Пароли не совпадают")
      return
    }
    try {
      await api.resetPassword({ email: emailInput || state?.email, code, password })
      navigate("/", { state: { message: "Пароль изменён. Войдите с новым паролем." } })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthShell
      title="Новый пароль"
      catVisible={Boolean(code || password)}
      footer={
        <p className="auth-footer">
          <Link to="/">Войти</Link>
        </p>
      }
    >
      <form onSubmit={submit}>
        {error && <div className="auth-error">{error}</div>}
        {!state?.email && (
          <label className="auth-field">
            <span className="auth-field__label">Почта</span>
            <span className="auth-field__input-wrap">
              <input
                className="auth-field__input"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
              />
            </span>
          </label>
        )}
        {state?.email && <p className="auth-hint-text">Код отправлен на {state.email}</p>}
        {devCode && (
          <p className="verify-dev-code" style={{ marginBottom: 12 }}>
            Код: <strong>{devCode}</strong>
          </p>
        )}
        <label className="auth-field">
          <span className="auth-field__label">Код из письма</span>
          <span className="auth-field__input-wrap">
            <input
              className="auth-field__input"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              inputMode="numeric"
            />
          </span>
        </label>
        <PasswordField id="rp-pw" label="Новый пароль" value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordField id="rp-pwc" label="Подтверждение" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button type="submit" className="auth-submit">Сохранить пароль</button>
      </form>
    </AuthShell>
  )
}
