import { useState } from "react"
import "./uploads.css"

export function UploadsPage() {
  const [form, setForm] = useState({ solution: "", presentation: "", description: "" })
  const [msg, setMsg] = useState("")

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const list = JSON.parse(localStorage.getItem("solutions") || "[]")
    list.push({ ...form, at: new Date().toISOString() })
    localStorage.setItem("solutions", JSON.stringify(list))
    setForm({ solution: "", presentation: "", description: "" })
    setMsg("Решение прикреплено")
    setTimeout(() => setMsg(""), 2500)
  }

  return (
    <div className="uploads-page">
      <h1 className="dashboard-page-title" style={{ textAlign: "center", width: "100%" }}>Загрузка решений</h1>
      <form className="uploads-card" onSubmit={submit}>
        <label className="uploads-field">
          <span>Ссылка на решение</span>
          <input value={form.solution} onChange={set("solution")} required />
        </label>
        <label className="uploads-field">
          <span>Ссылка на презентацию</span>
          <input value={form.presentation} onChange={set("presentation")} />
        </label>
        <label className="uploads-field">
          <span>Название / описание (необязательно)</span>
          <input value={form.description} onChange={set("description")} />
        </label>
        <button type="submit" className="auth-submit">Прикрепить решение</button>
        {msg && <p className="verify-info">{msg}</p>}
      </form>
    </div>
  )
}
