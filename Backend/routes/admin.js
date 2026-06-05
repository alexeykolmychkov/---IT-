import { Router } from "express"
import { getUsers, saveUsers, getCases, saveCases, getMaterials, saveMaterials } from "../store/db.js"

const router = Router()

function adminGuard(req, res, next) {
  const secret = req.headers["x-admin-secret"]
  if (secret !== (process.env.ADMIN_SECRET || "Sasad100!")) {
    return res.status(403).json({ error: "Неверный код администратора" })
  }
  next()
}

router.use(adminGuard)

router.get("/users", (_req, res) => {
  const users = getUsers().map((u) => ({
    id: u.id,
    lastName: u.lastName,
    firstName: u.firstName,
    email: u.email,
    phone: u.phone,
    age: u.age,
    city: u.city,
    emailVerified: u.emailVerified,
    twoFactorVerified: u.twoFactorVerified,
    createdAt: u.createdAt,
  }))
  res.json({ users })
})

router.get("/cases", (_req, res) => {
  res.json({ cases: getCases() })
})

router.put("/cases", (req, res) => {
  const { cases } = req.body
  if (!Array.isArray(cases)) return res.status(400).json({ error: "Некорректные данные" })
  saveCases(cases)
  res.json({ ok: true, cases: getCases() })
})

router.delete("/cases/:id", (req, res) => {
  saveCases(getCases().filter((c) => c.id !== req.params.id))
  res.json({ ok: true, cases: getCases() })
})

router.get("/materials", (_req, res) => {
  res.json({ materials: getMaterials() })
})

router.put("/materials", (req, res) => {
  saveMaterials(req.body.materials)
  res.json({ ok: true, materials: getMaterials() })
})

router.delete("/users/:id", (req, res) => {
  const users = getUsers().filter((u) => u.id !== req.params.id)
  saveUsers(users)
  res.json({ ok: true })
})

export default router
