import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Mail } from "lucide-react"
import { AuthShell, AuthField, PasswordField } from "../components/auth/AuthShell.jsx"
import { api } from "../api/client.js"

function formatPhone(value) {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (!digits) return ""
  let d = digits
  if (d[0] === "8") d = `7${d.slice(1)}`
  if (d[0] !== "7") d = `7${d}`
  const p = d.slice(1)
  let out = "+7"
  if (p.length > 0) out += ` (${p.slice(0, 3)}`
  if (p.length >= 3) out += `) ${p.slice(3, 6)}`
  if (p.length >= 6) out += `-${p.slice(6, 8)}`
  if (p.length >= 8) out += `-${p.slice(8, 10)}`
  return out
}

const CITIES = [
  "Москва",
  "Санкт-Петербург",
  "Казань",
  "Екатеринбург",
  "Новосибирск",
  "Нижний Новгород",
  "Самара",
  "Краснодар",
  "Уфа",
  "Волгоград",
  "Пермь",
  "Ростов-на-Дону",
  "Челябинск",
  "Воронеж",
  "Омск",
]

export function RegisterPage() {
  const [form, setForm] = useState({
    lastName: "",
    firstName: "",
    email: "",
    phone: "",
    age: "",
    city: "",
    password: "",
    confirm: "",
    consent: false,
  })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [catVisible, setCatVisible] = useState(false)
  const navigate = useNavigate()

  const set = (key) => (e) => {
    const value = key === "phone" ? formatPhone(e.target.value) : e.target.type === "checkbox" ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
    setCatVisible(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    if (!form.email.trim() || !form.firstName.trim() || !form.lastName.trim()) {
      setError("Заполните фамилию, имя и почту")
      return
    }
    if (form.password !== form.confirm) {
      setError("Пароли не совпадают")
      return
    }
    if (!form.consent) {
      setError("Нужно согласие на обработку данных")
      return
    }
    setLoading(true)
    try {
      const data = await api.register({
        lastName: form.lastName,
        firstName: form.firstName,
        email: form.email.trim(),
        phone: form.phone,
        age: form.age,
        city: form.city,
        password: form.password,
        consent: form.consent,
      })
      if (!data?.userId) {
        setError("Не удалось создать аккаунт")
        return
      }
      sessionStorage.setItem("pendingUserId", data.userId)
      navigate("/verify-email", {
        state: {
          userId: data.userId,
          email: form.email,
          devCode: data.devCode,
          message: data.message,
        },
      })
    } catch (err) {
      if (err.status === 409) {
        setError("Эта почта уже зарегистрирована. Войдите или укажите другую почту.")
      } else {
        setError(err.message || "Ошибка регистрации")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Регистрация"
      wide
      catVisible={catVisible}
      onInputActivity={() => setCatVisible(true)}
      footer={
        <p className="auth-footer">
          Уже есть аккаунт? <Link to="/">Войти</Link>
        </p>
      }
    >
      <form onSubmit={submit}>
        {error && <div className="auth-error">{error}</div>}
        <div className="auth-grid-2">
          <AuthField id="ln" label="Фамилия" value={form.lastName} onChange={set("lastName")} />
          <AuthField id="fn" label="Имя" value={form.firstName} onChange={set("firstName")} />
        </div>
        <AuthField id="em" label="Почта" type="email" icon={Mail} value={form.email} onChange={set("email")} />
        <div className="auth-grid-2">
          <AuthField id="ph" label="Телефон" value={form.phone} onChange={set("phone")} placeholder="+7 (___) ___-__-__" />
          <AuthField id="age" label="Возраст" type="number" min={10} max={100} step={1} value={form.age} onChange={set("age")} />
        </div>
        <label className="auth-field" htmlFor="city">
          <span className="auth-field__label-row">
            <span className="auth-field__label">Город</span>
          </span>
          <span className="auth-field__input-wrap">
            <select id="city" className="auth-field__input" value={form.city} onChange={set("city")}>
              <option value="" disabled>
                Выберите город
              </option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </span>
        </label>
        <PasswordField id="pw" label="Пароль" value={form.password} onChange={set("password")} />
        <PasswordField id="pwc" label="Подтверждение пароля" value={form.confirm} onChange={set("confirm")} />
        <label className="auth-consent">
          <input type="checkbox" checked={form.consent} onChange={set("consent")} />
          <span>
            Даю согласие на <a href="#privacy">обработку персональных данных</a>
          </span>
        </label>
        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? "Отправка…" : "Получить код"}
        </button>
      </form>
    </AuthShell>
  )
}
