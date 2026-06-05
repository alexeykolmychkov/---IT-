import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { ThemeProvider } from "./context/ThemeContext.jsx"
import { AuthProvider, useAuth } from "./context/AuthContext.jsx"
import { LoginPage } from "./pages/LoginPage.jsx"
import { RegisterPage } from "./pages/RegisterPage.jsx"
import { VerifyEmailPage } from "./pages/VerifyEmailPage.jsx"
import { Verify2FAPage } from "./pages/Verify2FAPage.jsx"
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage.jsx"
import { ResetPasswordPage } from "./pages/ResetPasswordPage.jsx"
import { DashboardLayout } from "./components/layout/dashboard-layout.jsx"
import { ProfilePage } from "./pages/dashboard/ProfilePage.jsx"
import { TeamPage } from "./pages/dashboard/TeamPage.jsx"
import { EventsPage } from "./pages/dashboard/EventsPage.jsx"
import { CasesPage } from "./components/pages/cases-page.jsx"
import { MaterialsPage } from "./pages/dashboard/MaterialsPage.jsx"
import { UploadsPage } from "./pages/dashboard/UploadsPage.jsx"
import { AdminPanel } from "./components/ui/admin-panel.jsx"
import "./index.css"
import "./pages/dashboard/materials.css"
import "./pages/dashboard/uploads.css"
import "./pages/dashboard/team.css"

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="app-loading">Загрузка…</div>
  if (!user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/verify-2fa" element={<Verify2FAPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="cases" replace />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="cases" element={<CasesPage />} />
              <Route path="materials" element={<MaterialsPage />} />
              <Route path="uploads" element={<UploadsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
