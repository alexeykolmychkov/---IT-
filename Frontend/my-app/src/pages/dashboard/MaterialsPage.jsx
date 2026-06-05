import { useEffect, useState } from "react"
import { api } from "../../api/client.js"
import "./materials.css"

export function MaterialsPage() {
  const [materials, setMaterials] = useState([])

  useEffect(() => {
    api.getMaterials()
      .then((d) => setMaterials(Array.isArray(d.materials) ? d.materials : []))
      .catch(console.error)
  }, [])

  return (
    <div className="materials-page">
      <h1 className="dashboard-page-title">Материал кейса</h1>
      {materials.length === 0 ? (
        <p className="materials-empty">Материалы пока не добавлены администратором.</p>
      ) : (
        <div className="materials-blocks">
          {materials.map((item) => (
            <article key={item.id} className="material-block">
              {item.title && <h3 className="material-block__title">{item.title}</h3>}
              <div className="material-block__content">{item.content || " "}</div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
