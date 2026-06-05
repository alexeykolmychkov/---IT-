import { Router } from "express"
import { getCases, getMaterials } from "../store/db.js"

const router = Router()

router.get("/cases", (_req, res) => {
  res.json({ cases: getCases() })
})

router.get("/materials", (_req, res) => {
  res.json({ materials: getMaterials() })
})

export default router
