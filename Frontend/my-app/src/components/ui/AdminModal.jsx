import { useState } from "react"
import { useNavigate } from "react-router-dom"
import "./admin-login-modal.css"

const ADMIN_CODE = "Sasad100!"

export function AdminModal({ open, onClose }) {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const navigate = useNavigate()

  if (!open) return null

  const submit = (e) => {
    e.preventDefault()
    if (code !== ADMIN_CODE) {
      setError("Неверный код")
      return
    }
    sessionStorage.setItem("adminSecret", ADMIN_CODE)
    onClose()
    navigate("/admin", { replace: true })
  }

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <form className="admin-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>Вход для администратора</h2>
        <p>Введите секретный код</p>
        <input
          type="password"
          value={code}
          onChange={(e) => { setCode(e.target.value); setError("") }}
          placeholder="Код доступа"
          autoFocus
        />
        {error && <div className="admin-modal-error">{error}</div>}
        <div className="admin-modal-actions">
          <button type="button" onClick={onClose}>Отмена</button>
          <button type="submit">Войти</button>
        </div>
      </form>
    </div>
  )
}
