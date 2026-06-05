import { useEffect, useMemo, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { api } from "../../api/client.js"
import { useAuth } from "../../context/AuthContext.jsx"
import "./cases-page.css"

export function CasesPage() {
  const [cases, setCases] = useState([])
  const [error, setError] = useState("")
  const [focusedCaseId, setFocusedCaseId] = useState("")
  const { user } = useAuth()
  const location = useLocation()
  const focusedCaseRef = useRef(null)

  const focusCaseIdFromState = useMemo(() => location.state?.focusCaseId || "", [location.state])

  useEffect(() => {
    refresh()
  }, [])

  useEffect(() => {
    if (!focusCaseIdFromState) return
    setFocusedCaseId(focusCaseIdFromState)
  }, [focusCaseIdFromState])

  useEffect(() => {
    if (!focusedCaseId || !focusedCaseRef.current) return
    focusedCaseRef.current.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [focusedCaseId, cases])

  const refresh = async () => {
    setError("")
    try {
      const data = await api.getCases()
      setCases(data.cases || [])
    } catch (e) {
      setError(e?.message || "Ошибка загрузки кейсов")
    }
  }

  const toggleRegistration = async (c) => {
    setError("")
    try {
      if (c.registeredByMe) {
        await api.leaveCase({ caseId: c.id })
      } else {
        await api.registerCase({ caseId: c.id })
      }
      await refresh()
    } catch (e) {
      setError(e?.message || "Не удалось выполнить операцию")
    }
  }

  return (
    <div className="cases-page">
      <h1 className="dashboard-page-title">Кейсы</h1>
      {error && <div className="cases-error">{error}</div>}
      {cases.length === 0 ? (
        <p className="cases-empty">Кейсы пока не добавлены. Администратор может добавить их в админ-панели.</p>
      ) : (
        <div className="cases-grid-dynamic">
          {cases.map((item) => (
            <div
              key={item.id}
              ref={focusedCaseId === item.id ? focusedCaseRef : null}
              className={`case-card-dynamic${focusedCaseId === item.id ? " is-selected" : ""}`}
            >
              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
              {item.event?.title && (
                <p className="case-card-event">
                  {item.event.title} · {item.event.datetime}
                </p>
              )}
              <div className="case-card-spots">
                <span>Свободно: <strong>{item.freeSpots}</strong></span>
                <span>Вместимость: <strong>{item.capacity}</strong></span>
              </div>
              <button
                type="button"
                className="case-register-btn"
                disabled={item.registeredByMe || item.freeSpots <= 0}
                onClick={() => toggleRegistration(item)}
              >
                {item.registeredByMe ? "Вы записаны" : item.freeSpots <= 0 ? "Мест нет" : "Записаться"}
              </button>
              {item.registeredByMe && (
                <button
                  type="button"
                  className="case-leave-btn"
                  onClick={() => toggleRegistration(item)}
                >
                  Отменить запись
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
