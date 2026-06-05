import { useEffect, useState } from "react"
import { useAuth } from "../../context/AuthContext.jsx"
import { api } from "../../api/client.js"
import "./team.css"

export function TeamPage() {
  const { user } = useAuth()
  const [team, setTeam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState("create")
  const [error, setError] = useState("")
  const [msg, setMsg] = useState("")
  const [showInvite, setShowInvite] = useState(false)

  const [createForm, setCreateForm] = useState({ name: "", description: "" })
  const [joinCode, setJoinCode] = useState("")

  const load = () => {
    setLoading(true)
    api.getMyTeam()
      .then((d) => setTeam(d.team))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const createTeam = async (e) => {
    e.preventDefault()
    setError("")
    try {
      const data = await api.createTeam({
        name: createForm.name,
        description: createForm.description,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      })
      setTeam(data.team)
      setMsg("Команда создана")
    } catch (err) {
      setError(err.message)
    }
  }

  const joinTeam = async (e) => {
    e.preventDefault()
    setError("")
    try {
      const data = await api.joinTeam({
        inviteCode: joinCode,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      })
      setTeam(data.team)
      setJoinCode("")
      setMsg("Вы вступили в команду")
    } catch (err) {
      setError(err.message)
    }
  }

  const leaveTeam = async () => {
    if (!window.confirm("Выйти из команды?")) return
    try {
      await api.leaveTeam()
      setTeam(null)
      setShowInvite(false)
      setMsg("Вы вышли из команды")
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) return <p className="team-loading">Загрузка…</p>

  return (
    <div className="team-page">
      <h1 className="dashboard-page-title">Команда</h1>
      {msg && <p className="team-msg">{msg}</p>}
      {error && <div className="auth-error">{error}</div>}

      {team ? (
        <div className="dashboard-panel team-panel">
          <div className="team-header">
            <div>
              <h2>{team.name}</h2>
              {team.description && <p className="team-desc">{team.description}</p>}
            </div>
            <span className="team-badge">{team.members.length} уч.</span>
          </div>

          <ul className="team-members">
            {team.members.map((m) => (
              <li key={m.userId}>
                <strong>{m.lastName} {m.firstName}</strong>
                {m.email && <span>{m.email}</span>}
                {m.userId === team.ownerId && <em> — капитан</em>}
              </li>
            ))}
          </ul>

          <div className="team-actions">
            <button type="button" className="auth-submit team-btn" onClick={() => setShowInvite(true)}>
              Добавить участника
            </button>
            <button type="button" className="team-btn-secondary" onClick={leaveTeam}>
              Выйти из команды
            </button>
          </div>

          {showInvite && (
            <div className="team-invite-box">
              <p>Отправьте этот код участнику — он введёт его в разделе «Присоединиться к команде»:</p>
              <code className="team-invite-code">{team.inviteCode}</code>
              <button type="button" className="team-btn-secondary" onClick={() => setShowInvite(false)}>
                Закрыть
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="team-tabs">
          <button type="button" className={mode === "create" ? "active" : ""} onClick={() => setMode("create")}>
            Создать команду
          </button>
          <button type="button" className={mode === "join" ? "active" : ""} onClick={() => setMode("join")}>
            Присоединиться
          </button>
        </div>
      )}

      {!team && mode === "create" && (
        <form className="dashboard-panel team-form" onSubmit={createTeam}>
          <label className="dashboard-field">
            <span>Название команды *</span>
            <input value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} required />
          </label>
          <label className="dashboard-field">
            <span>Описание (необязательно)</span>
            <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              rows={3}
            />
          </label>
          <button type="submit" className="auth-submit">Создать команду</button>
        </form>
      )}

      {!team && mode === "join" && (
        <form className="dashboard-panel team-form" onSubmit={joinTeam}>
          <label className="dashboard-field">
            <span>Код приглашения</span>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Например: ABC12XY"
              required
            />
          </label>
          <button type="submit" className="auth-submit">Присоединиться к команде</button>
        </form>
      )}

      {team && (
        <details className="team-join-details">
          <summary>Присоединиться к другой команде</summary>
          <p className="team-join-hint">Сначала выйдите из текущей команды</p>
        </details>
      )}
    </div>
  )
}
