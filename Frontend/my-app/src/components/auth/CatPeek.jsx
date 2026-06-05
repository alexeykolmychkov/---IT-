import { useEffect, useRef, useState } from "react"
import "./cat-peek.css"

export function CatPeek({ visible }) {
  const imgRef = useRef(null)
  const [imgHeight, setImgHeight] = useState(0)

  useEffect(() => {
    const img = imgRef.current
    if (!img) return
    const update = () => setImgHeight(img.offsetHeight || 200)
    update()
    img.addEventListener("load", update)
    return () => img.removeEventListener("load", update)
  }, [])

  return (
    <div
      className={`auth-cat-peek${visible ? " auth-cat-peek--visible" : ""}`}
      style={{ "--cat-height": imgHeight ? `${imgHeight}px` : "200px" }}
      aria-hidden="true"
    >
      <img
        ref={imgRef}
        src="/images/cat-peek.png"
        alt=""
        className="auth-cat-peek__img"
      />
    </div>
  )
}
