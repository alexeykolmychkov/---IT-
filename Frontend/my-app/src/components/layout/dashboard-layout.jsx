import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { User, UserCheck, LayoutGrid, BookOpen, Upload, ChevronRight, Sun, Moon, CalendarDays } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useAuth } from "../../context/AuthContext.jsx"
import { AdminModal } from "../ui/AdminModal.jsx"
import { useState } from "react"
import { APP_LOGO_SRC } from "../../assets/branding.js"
import "./dashboard-layout.css"

const NAV = [
  { to: "/dashboard/profile", label: "Личная информация", icon: User },
  { to: "/dashboard/events", label: "События", icon: CalendarDays },
  { to: "/dashboard/team", label: "Команда", icon: UserCheck },
  { to: "/dashboard/cases", label: "Кейсы", icon: LayoutGrid },
  { to: "/dashboard/materials", label: "Материал кейса", icon: BookOpen },
  { to: "/dashboard/uploads", label: "Загрузки решений", icon: Upload },
]

export function DashboardLayout() {
  const { dark, toggle } = useTheme()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [adminOpen, setAdminOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate("/")
  }

  return (
    <div className={`dashboard-shell ${dark ? "theme-dark" : "theme-light"}`}>
      <aside className="dashboard-sidebar">
        <img src={APP_LOGO_SRC} alt="CAT logo" className="dashboard-logo-img" />
        <nav className="dashboard-nav">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `dashboard-nav-item${isActive ? " is-active" : ""}`}>
              <Icon size={18} />
              <span>{label}</span>
              <ChevronRight size={16} className="dashboard-nav-chevron" />
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-header">
          <button type="button" className="auth-admin-btn" onClick={() => setAdminOpen(true)}>Админ</button>
          <button type="button" className="auth-theme-btn" onClick={toggle} aria-label="Тема">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" className="dashboard-logout-btn" onClick={handleLogout}>Выйти</button>
        </header>
        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>

      <AdminModal open={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  )
}
