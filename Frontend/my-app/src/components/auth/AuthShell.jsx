import { useState } from "react"
import { Link } from "react-router-dom"
import { Moon, Sun, Mail, Lock, Eye, EyeOff } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { CatPeek } from "./CatPeek.jsx"
import { AdminModal } from "../ui/AdminModal.jsx"
import { APP_LOGO_SRC } from "../../assets/branding.js"
import "./auth-shell.css"

export function AuthShell({
  title,
  children,
  footer,
  catVisible,
  onInputActivity,
  wide = false,
}) {
  const { dark, toggle } = useTheme()
  const [adminOpen, setAdminOpen] = useState(false)

  return (
    <div className={`auth-page ${dark ? "theme-dark" : "theme-light"}`}>
      <div className="auth-topbar">
        <img src={APP_LOGO_SRC} alt="CAT logo" className="auth-topbar-logo" />
        <button type="button" className="auth-admin-btn" onClick={() => setAdminOpen(true)}>
          Админ
        </button>
        <button type="button" className="auth-theme-btn" onClick={toggle} aria-label="Сменить тему">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="auth-center">
        <div className={`auth-card-wrap${wide ? " auth-card-wrap--wide" : ""}`}>
          <div className="auth-card" onFocusCapture={onInputActivity}>
            <CatPeek visible={catVisible} />
            <div className="auth-card__inner">
              <h1 className="auth-card__title">{title}</h1>
              {children}
            </div>
          </div>
        </div>
        {footer}
      </div>

      <AdminModal open={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  )
}

export function AuthField({ label, type = "text", icon: Icon, value, onChange, placeholder, extra, id, ...rest }) {
  return (
    <label className="auth-field" htmlFor={id}>
      <span className="auth-field__label-row">
        <span className="auth-field__label">{label}</span>
        {extra}
      </span>
      <span className="auth-field__input-wrap">
        {Icon && <Icon size={16} className="auth-field__icon" />}
        <input
          id={id}
          className="auth-field__input"
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          {...rest}
        />
      </span>
    </label>
  )
}

export function PasswordField({ label, value, onChange, id, extra }) {
  const [show, setShow] = useState(false)
  return (
    <label className="auth-field" htmlFor={id}>
      <span className="auth-field__label-row">
        <span className="auth-field__label">{label}</span>
        {extra}
      </span>
      <span className="auth-field__input-wrap">
        <Lock size={16} className="auth-field__icon" />
        <input
          id={id}
          className="auth-field__input"
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
        />
        <button type="button" className="auth-field__eye" onClick={() => setShow((s) => !s)} tabIndex={-1}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </label>
  )
}

export { Mail }
