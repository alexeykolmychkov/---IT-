import { useEffect, useState } from "react"
import { User } from "lucide-react"
import { useAuth } from "../../context/AuthContext.jsx"
import { api } from "../../api/client.js"

export function ProfilePage() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({
    lastName: "",
    firstName: "",
    email: "",
    age: "",
    phone: "",
    city: "",
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (user) {
      setForm({
        lastName: user.lastName || "",
        firstName: user.firstName || "",
        email: user.email || "",
        age: user.age || "",
        phone: user.phone || "",
        city: user.city || "",
      })
    }
  }, [user])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    const data = await api.updateProfile(form)
    setUser(data.user)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="profile-page">
      <h1 className="dashboard-page-title">Личная информация</h1>
      <form onSubmit={save} className="dashboard-panel profile-panel">
        <div className="profile-avatar-field">
          <User size={48} />
        </div>
        <label className="dashboard-field">
          <span className="dashboard-field-label">Фамилия</span>
          <input value={form.lastName} onChange={set("lastName")} />
        </label>
        <label className="dashboard-field">
          <span className="dashboard-field-label">Имя</span>
          <input value={form.firstName} onChange={set("firstName")} />
        </label>
        <label className="dashboard-field">
          <span className="dashboard-field-label">Почта</span>
          <input type="email" value={form.email} onChange={set("email")} />
        </label>
        <label className="dashboard-field">
          <span className="dashboard-field-label">Возраст</span>
          <input value={form.age} onChange={set("age")} />
        </label>
        <label className="dashboard-field">
          <span className="dashboard-field-label">Телефон</span>
          <input value={form.phone} onChange={set("phone")} />
        </label>
        <label className="dashboard-field">
          <span className="dashboard-field-label">Город</span>
          <input value={form.city} onChange={set("city")} />
        </label>
        <button type="submit" className="auth-submit profile-save-btn">Сохранить</button>
        {saved && <p className="verify-info">Сохранено</p>}
      </form>
    </div>
  )
}
