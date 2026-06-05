import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Moon, Sun, Users, LayoutGrid, BookOpen, LogOut, Home, Trash2, FileDown, Plus, CalendarDays } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { api } from "../../api/client.js"
import { APP_LOGO_SRC } from "../../assets/branding.js"
import "./admin-panel.css"

export function AdminPanel() {
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [tab, setTab] = useState("users")
  const [users, setUsers] = useState([])
  const [cases, setCases] = useState([])
  const [events, setEvents] = useState([])
  const [materials, setMaterials] = useState([])
  const [msg, setMsg] = useState("")
  const [ready, setReady] = useState(false)
  const [error, setError] = useState("")
  const [newEvent, setNewEvent] = useState({ title: "", datetime: "", description: "" })

  const makeMaterial = () => ({ id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title: "", content: "" })

  const load = async () => {
    setError("")
    const [u, c, m, e] = await Promise.all([
      api.adminUsers(),
      api.adminCases(),
      api.adminMaterials(),
      api.adminEvents(),
    ])
    setUsers(u.users || [])
    setCases(c.cases || [])
    setMaterials(Array.isArray(m.materials) ? m.materials : [])
    setEvents(Array.isArray(e.events) ? e.events : [])
    setReady(true)
  }

  useEffect(() => {
    if (!sessionStorage.getItem("adminSecret")) {
      navigate("/", { replace: true })
      return
    }
    load().catch(() => {
      setError("Не удалось загрузить данные админ-панели")
      setReady(true)
    })
  }, [navigate])

  const flash = (text) => {
    setMsg(text)
    setTimeout(() => setMsg(""), 2500)
  }

  const saveCases = async () => {
    await api.adminSaveCases(cases)
    flash("Кейсы сохранены")
  }

  const saveMaterials = async () => {
    await api.adminSaveMaterials(materials)
    flash("Материалы сохранены")
  }

  const saveEventsAndCases = async () => {
    await api.adminSaveEvents(events)
    await api.adminSaveCases(cases)
    flash("События и кейсы сохранены")
  }

  const addCase = (eventId = events[0]?.id || null) => {
    setCases([
      ...cases,
      { id: `case-${Date.now()}`, eventId, title: "", description: "", capacity: 10 },
    ])
  }

  const updateCase = (id, field, value) => {
    setCases(cases.map((c) => (c.id === id ? { ...c, [field]: value } : c)))
  }

  const updateEvent = (id, field, value) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)))
  }

  const addEvent = () => {
    const title = newEvent.title.trim()
    const description = newEvent.description.trim()
    const datetime = newEvent.datetime
    if (!title || !datetime) {
      flash("Укажите название и дату/время события")
      return
    }
    setEvents((prev) => [
      ...prev,
      { id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, datetime, description },
    ])
    setNewEvent({ title: "", datetime: "", description: "" })
  }

  const addMaterial = () => {
    setMaterials((prev) => [...prev, makeMaterial()])
  }

  const updateMaterial = (id, field, value) => {
    setMaterials((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)))
  }

  const removeMaterial = (id) => {
    setMaterials((prev) => prev.filter((item) => item.id !== id))
  }

  const toCsvValue = (value) => `"${String(value ?? "").replace(/"/g, "\"\"")}"`

  const downloadCsv = (filename, columns, rows) => {
    const header = columns.map((col) => toCsvValue(col.label)).join(",")
    const body = rows.map((row) => columns.map((col) => toCsvValue(row[col.key])).join(",")).join("\n")
    const csv = `${header}\n${body}`
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const exportUsersCsv = () => {
    downloadCsv(
      `users-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { key: "lastName", label: "Фамилия" },
        { key: "firstName", label: "Имя" },
        { key: "email", label: "Почта" },
        { key: "phone", label: "Телефон" },
        { key: "age", label: "Возраст" },
        { key: "city", label: "Город" },
        { key: "emailVerified", label: "Почта подтверждена" },
        { key: "twoFactorVerified", label: "2FA подтверждена" },
        { key: "createdAt", label: "Дата регистрации" },
      ],
      users,
    )
    flash("CSV с участниками выгружен")
  }

  const exportCasesCsv = () => {
    downloadCsv(
      `cases-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { key: "title", label: "Название кейса" },
        { key: "description", label: "Описание" },
      ],
      cases,
    )
    flash("CSV с кейсами выгружен")
  }

  const exportMaterialsCsv = () => {
    downloadCsv(
      `materials-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { key: "title", label: "Заголовок материала" },
        { key: "content", label: "Контент" },
      ],
      materials,
    )
    flash("CSV с материалами выгружен")
  }

  const removeCase = async (id) => {
    if (!window.confirm("Удалить этот кейс?")) return
    try {
      const data = await api.adminDeleteCase(id)
      setCases(data.cases || cases.filter((c) => c.id !== id))
      flash("Кейс удалён")
    } catch {
      setCases(cases.filter((c) => c.id !== id))
      await api.adminSaveCases(cases.filter((c) => c.id !== id))
      flash("Кейс удалён")
    }
  }

  const logout = () => {
    sessionStorage.removeItem("adminSecret")
    navigate("/", { replace: true })
  }

  if (!ready) {
    return <div className={`admin-page ${dark ? "theme-dark" : "theme-light"}`}><p className="admin-loading">Загрузка…</p></div>
  }

  return (
    <div className={`admin-page ${dark ? "theme-dark" : "theme-light"}`}>
      <header className="admin-page-header">
        <div className="admin-page-brand">
          <img src={APP_LOGO_SRC} alt="CAT logo" className="admin-page-logo-img" />
          <div>
            <h1>Админ-панель</h1>
            <p>Участники, кейсы и материалы</p>
          </div>
        </div>
        <div className="admin-page-actions">
          <Link to="/" className="admin-page-link"><Home size={16} /> На сайт</Link>
          <button type="button" className="auth-theme-btn" onClick={toggle}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" className="admin-page-logout" onClick={logout}>
            <LogOut size={16} /> Выйти
          </button>
        </div>
      </header>

      {msg && <div className="admin-flash-bar">{msg}</div>}
      {error && <div className="admin-error-bar">{error}</div>}

      <div className="admin-page-body">
        <nav className="admin-side-nav">
          <button type="button" className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}>
            <Users size={18} /> Участники
          </button>
          <button type="button" className={tab === "cases" ? "active" : ""} onClick={() => setTab("cases")}>
            <LayoutGrid size={18} /> Кейсы
          </button>
          <button type="button" className={tab === "materials" ? "active" : ""} onClick={() => setTab("materials")}>
            <BookOpen size={18} /> Материалы
          </button>
          <button type="button" className={tab === "events" ? "active" : ""} onClick={() => setTab("events")}>
            <CalendarDays size={18} /> События
          </button>
        </nav>

        <main className="admin-main-card">
          <section className="admin-metrics">
            <article>
              <strong>{users.length}</strong>
              <span>Участников</span>
            </article>
            <article>
              <strong>{cases.length}</strong>
              <span>Кейсов</span>
            </article>
            <article>
              <strong>{materials.length}</strong>
              <span>Материалов</span>
            </article>
          </section>

          {tab === "users" && (
            <section>
              <div className="admin-section-head">
                <h2>Участники ({users.length})</h2>
                <button type="button" className="admin-btn-secondary" onClick={exportUsersCsv}>
                  <FileDown size={16} /> Экспорт CSV
                </button>
              </div>
              {users.length === 0 ? (
                <p className="admin-empty">Пока никто не зарегистрировался</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ФИО</th>
                        <th>Почта</th>
                        <th>Телефон</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td>{u.lastName} {u.firstName}</td>
                          <td>{u.email}</td>
                          <td>{u.phone || "—"}</td>
                          <td>
                            <button type="button" className="admin-danger" onClick={async () => {
                              await api.adminDeleteUser(u.id)
                              await load()
                            }}>Удалить</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === "cases" && (
            <section>
              <div className="admin-section-head">
                <h2>Кейсы ({cases.length})</h2>
                <div className="admin-actions-group">
                  <button type="button" className="admin-btn-secondary" onClick={exportCasesCsv}>
                    <FileDown size={16} /> Экспорт CSV
                  </button>
                  <button type="button" className="admin-btn-primary" onClick={() => addCase()}>
                    <Plus size={16} /> Добавить кейс
                  </button>
                </div>
              </div>
              <p className="admin-hint">Здесь задается вместимость кейса. Свободные места считаются автоматически по регистрациям участников.</p>
              {cases.length === 0 && <p className="admin-empty">Добавьте первый кейс</p>}
              {cases.map((c, index) => (
                <div className="admin-case-row" key={c.id}>
                  <div className="admin-case-row__head">
                    <span>Кейс {index + 1}</span>
                    <button type="button" className="admin-icon-btn" onClick={() => removeCase(c.id)} title="Удалить">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <label className="admin-material-field">
                    Событие
                    <select
                      value={c.eventId || ""}
                      onChange={(e) => updateCase(c.id, "eventId", e.target.value || null)}
                    >
                      <option value="">Без события</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title} ({ev.datetime})
                        </option>
                      ))}
                    </select>
                  </label>
                  <input
                    value={c.title}
                    onChange={(e) => updateCase(c.id, "title", e.target.value)}
                    placeholder="Название кейса"
                  />
                  <textarea
                    value={c.description || ""}
                    onChange={(e) => updateCase(c.id, "description", e.target.value)}
                    placeholder="Описание кейса"
                    rows={3}
                  />
                  <label className="admin-material-field">
                    Вместимость (кол-во регистраций)
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={Number.isFinite(Number(c.capacity)) ? Number(c.capacity) : 0}
                      onChange={(e) => updateCase(c.id, "capacity", Number(e.target.value))}
                    />
                  </label>
                  <div className="admin-seat-stats">
                    <span>Зарегистрировано: <strong>{Number(c.registered || 0)}</strong></span>
                    <span>Свободно: <strong>{Math.max(0, Number(c.capacity || 0) - Number(c.registered || 0))}</strong></span>
                  </div>
                </div>
              ))}
              {cases.length > 0 && (
                <button type="button" className="admin-btn-primary" onClick={saveCases}>Сохранить все кейсы</button>
              )}
            </section>
          )}

          {tab === "events" && (
            <section>
              <div className="admin-section-head">
                <h2>События ({events.length})</h2>
                <button type="button" className="admin-btn-primary" onClick={saveEventsAndCases}>
                  Сохранить события и кейсы
                </button>
              </div>
              <p className="admin-hint">Создай событие, затем добавь туда кейсы. Вместимость настраивается в вкладке «Кейсы».</p>

              <div className="admin-case-row">
                <div className="admin-case-row__head">
                  <span>Новое событие</span>
                </div>
                <input
                  value={newEvent.title}
                  onChange={(e) => setNewEvent((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Название события"
                />
                <input
                  type="datetime-local"
                  value={newEvent.datetime}
                  onChange={(e) => setNewEvent((p) => ({ ...p, datetime: e.target.value }))}
                />
                <textarea
                  value={newEvent.description}
                  onChange={(e) => setNewEvent((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Описание события"
                  rows={3}
                />
                <button type="button" className="admin-btn-primary" onClick={addEvent}>
                  <Plus size={16} /> Добавить событие
                </button>
              </div>

              {events.length === 0 && <p className="admin-empty">Сначала добавь событие.</p>}

              {events.map((ev) => {
                const evCases = cases.filter((c) => c.eventId === ev.id)
                return (
                  <div className="admin-case-row" key={ev.id}>
                    <div className="admin-case-row__head">
                      <span>{ev.title || "Без названия"}</span>
                    </div>

                    <label className="admin-material-field">
                      Название события
                      <input value={ev.title} onChange={(e) => updateEvent(ev.id, "title", e.target.value)} />
                    </label>
                    <label className="admin-material-field">
                      Дата и время
                      <input
                        type="datetime-local"
                        value={ev.datetime || ""}
                        onChange={(e) => updateEvent(ev.id, "datetime", e.target.value)}
                      />
                    </label>
                    <label className="admin-material-field">
                      Описание
                      <textarea
                        value={ev.description || ""}
                        onChange={(e) => updateEvent(ev.id, "description", e.target.value)}
                        rows={3}
                      />
                    </label>

                    <div className="admin-sep" />

                    <div className="admin-section-head" style={{ marginBottom: 0 }}>
                      <h3 style={{ margin: 0, fontSize: "1rem" }}>Кейсы в событии ({evCases.length})</h3>
                      <button type="button" className="admin-btn-secondary" onClick={() => addCase(ev.id)}>
                        <Plus size={16} /> Добавить кейс
                      </button>
                    </div>

                    {evCases.length === 0 ? (
                      <p className="admin-empty">Пока нет кейсов.</p>
                    ) : (
                      <div className="admin-event-cases">
                        {evCases.map((c, idx) => (
                          <div className="admin-event-case-row" key={c.id}>
                            <div className="admin-case-row__head">
                              <span>Кейс {idx + 1}</span>
                              <button type="button" className="admin-icon-btn" onClick={() => removeCase(c.id)} title="Удалить">
                                <Trash2 size={16} />
                              </button>
                            </div>
                            <input
                              value={c.title}
                              onChange={(e) => updateCase(c.id, "title", e.target.value)}
                              placeholder="Название кейса"
                            />
                            <textarea
                              value={c.description || ""}
                              onChange={(e) => updateCase(c.id, "description", e.target.value)}
                              placeholder="Описание кейса"
                              rows={3}
                            />
                            <div className="admin-seat-stats">
                              <span>Свободно: <strong>{Math.max(0, Number(c.capacity || 0) - Number(c.registered || 0))}</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </section>
          )}

          {tab === "materials" && (
            <section>
              <div className="admin-section-head">
                <h2>Материал кейса ({materials.length})</h2>
                <div className="admin-actions-group">
                  <button type="button" className="admin-btn-secondary" onClick={exportMaterialsCsv}>
                    <FileDown size={16} /> Экспорт CSV
                  </button>
                  <button type="button" className="admin-btn-primary" onClick={addMaterial}>
                    <Plus size={16} /> Добавить материал
                  </button>
                </div>
              </div>
              <p className="admin-hint">Количество карточек на странице участника автоматически равно количеству материалов ниже.</p>
              {materials.map((item, index) => (
                <div className="admin-case-row" key={item.id}>
                  <div className="admin-case-row__head">
                    <span>Материал {index + 1}</span>
                    <button type="button" className="admin-icon-btn" onClick={() => removeMaterial(item.id)} title="Удалить">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <input
                    value={item.title || ""}
                    onChange={(e) => updateMaterial(item.id, "title", e.target.value)}
                    placeholder="Заголовок материала"
                  />
                  <textarea
                    value={item.content || ""}
                    onChange={(e) => updateMaterial(item.id, "content", e.target.value)}
                    placeholder="Текст материала"
                    rows={4}
                  />
                </div>
              ))}
              {materials.length === 0 && <p className="admin-empty">Пока нет материалов. Добавьте первый.</p>}
              <button type="button" className="admin-btn-primary" onClick={saveMaterials}>Сохранить материалы</button>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
