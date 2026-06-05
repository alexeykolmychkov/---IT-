import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../../api/client.js"

export function EventsPage() {
  const [cases, setCases] = useState([])
  const [error, setError] = useState("")
  const navigate = useNavigate()

  useEffect(() => {
    api.getCases()
      .then((data) => setCases(data.cases || []))
      .catch((e) => setError(e?.message || "Не удалось загрузить события"))
  }, [])

  const grouped = useMemo(() => {
    const map = new Map()
    for (const item of cases) {
      const key = item.event?.id || "no-event"
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          title: item.event?.title || "Кейсы без события",
          datetime: item.event?.datetime || "",
          description: item.event?.description || "",
          cases: [],
        })
      }
      map.get(key).cases.push(item)
    }
    return Array.from(map.values())
      .sort((a, b) => {
        if (a.id === "no-event") return 1
        if (b.id === "no-event") return -1
        return a.title.localeCompare(b.title, "ru")
      })
  }, [cases])

  return (
    <div className="events-page">
      <h1 className="dashboard-page-title">События</h1>
      {error && <div className="cases-error">{error}</div>}

      {grouped.length === 0 ? (
        <p className="cases-empty">События пока не добавлены.</p>
      ) : (
        <div className="events-list">
          {grouped.map((event) => (
            <section key={event.id} className="events-card">
              <h2>{event.title}</h2>
              {event.datetime && <p className="events-meta">Дата и время: {event.datetime}</p>}
              {event.description && <p className="events-description">{event.description}</p>}
              <p className="events-meta">Кейсов: {event.cases.length}</p>

              <div className="events-cases">
                {event.cases.map((c) => (
                  <article key={c.id} className="events-case-item">
                    <h3>{c.title}</h3>
                    {c.description && <p>{c.description}</p>}
                    <div className="case-card-spots">
                      <span>Свободно: <strong>{c.freeSpots}</strong></span>
                      <span>Вместимость: <strong>{c.capacity}</strong></span>
                    </div>
                    <button
                      type="button"
                      className="events-case-link-btn"
                      onClick={() => navigate("/dashboard/cases", { state: { focusCaseId: c.id } })}
                    >
                      Перейти к кейсу
                    </button>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

