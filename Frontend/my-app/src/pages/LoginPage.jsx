import { useState } from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { Mail } from "lucide-react"
import { AuthShell, AuthField, PasswordField } from "../components/auth/AuthShell.jsx"
import { api } from "../api/client.js"
import { useAuth } from "../context/AuthContext.jsx"

export function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [catVisible, setCatVisible] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { loginSession } = useAuth()
  const successMsg = location.state?.message

  const handleActivity = () => {
    setCatVisible(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    if (!email.trim() || !password.trim()) {
      setError("Введите почту и пароль")
      return
    }
    setLoading(true)
    try {
      const data = await api.login({ email: email.trim(), password })
      loginSession(data.token, data.user)
      navigate("/dashboard/cases")
    } catch (err) {
      if (err.data?.userId) {
        if (err.data.needsEmail) navigate("/verify-email", { state: { userId: err.data.userId } })
        else if (err.data.needs2fa) navigate("/verify-2fa", { state: { userId: err.data.userId } })
        return
      }
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Войдите в панель участника"
      catVisible={catVisible}
      onInputActivity={handleActivity}
      footer={
        <p className="auth-footer">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>
      }
    >
      <form onSubmit={submit}>
        {successMsg && <p className="auth-success">{successMsg}</p>}
        {error && <div className="auth-error">{error}</div>}
        <AuthField
          id="login-email"
          label="Почта"
          type="email"
          icon={Mail}
          value={email}
          onChange={(e) => { setEmail(e.target.value); setCatVisible(true) }}
        />
        <PasswordField
          id="login-password"
          label="Пароль"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setCatVisible(true) }}
          extra={<Link className="auth-link" to="/forgot-password">Забыли пароль?</Link>}
        />
        <button type="submit" className="auth-submit" disabled={loading}>{loading ? "Вход..." : "Войти"}</button>
      </form>
    </AuthShell>
  )
}
