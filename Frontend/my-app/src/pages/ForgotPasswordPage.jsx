import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Mail } from "lucide-react"
import { AuthShell, AuthField } from "../components/auth/AuthShell.jsx"
import { api } from "../api/client.js"

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [devCode, setDevCode] = useState("")
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    setDevCode("")
    try {
      const data = await api.forgotPassword({ email })
      navigate("/reset-password", {
        state: { email, devCode: data.devCode },
      })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthShell
      title="Восстановление пароля"
      catVisible={Boolean(email)}
      footer={
        <p className="auth-footer">
          <Link to="/">Вернуться ко входу</Link>
        </p>
      }
    >
      <form onSubmit={submit}>
        {error && <div className="auth-error">{error}</div>}
        <p className="auth-hint-text">Введите почту — мы отправим код для сброса пароля</p>
        <AuthField
          id="fp-email"
          label="Почта"
          type="email"
          icon={Mail}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="auth-submit">Отправить код</button>
      </form>
    </AuthShell>
  )
}
