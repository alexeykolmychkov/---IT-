import { Router } from "express"
import jwt from "jsonwebtoken"
import { v4 as uuid } from "uuid"
import { getTeams, saveTeams } from "../store/db.js"

const router = Router()

function genInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

function getUserId(req) {
  const header = req.headers.authorization || ""
  const token = header.replace("Bearer ", "")
  if (!token) return null
  if (token.startsWith("local-")) return token.replace("local-", "")
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret")
    return payload.id
  } catch {
    return null
  }
}

function findTeamByUserId(teams, userId) {
  return teams.find((t) => t.members.some((m) => m.userId === userId))
}

router.get("/my", (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: "Не авторизован" })
  const team = findTeamByUserId(getTeams(), userId)
  res.json({ team: team || null })
})

router.post("/create", (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: "Не авторизован" })
  const { name, description, firstName, lastName, email } = req.body
  if (!name?.trim()) return res.status(400).json({ error: "Укажите название команды" })

  const teams = getTeams()
  if (findTeamByUserId(teams, userId)) {
    return res.status(400).json({ error: "Вы уже состоите в команде" })
  }

  const team = {
    id: uuid(),
    name: name.trim(),
    description: (description || "").trim(),
    ownerId: userId,
    inviteCode: genInviteCode(),
    members: [{
      userId,
      firstName: firstName || "",
      lastName: lastName || "",
      email: email || "",
      joinedAt: new Date().toISOString(),
    }],
    createdAt: new Date().toISOString(),
  }
  teams.push(team)
  saveTeams(teams)
  res.json({ ok: true, team })
})

router.post("/join", (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: "Не авторизован" })
  const { inviteCode, firstName, lastName, email } = req.body
  const code = (inviteCode || "").trim().toUpperCase()
  if (!code) return res.status(400).json({ error: "Введите код приглашения" })

  const teams = getTeams()
  if (findTeamByUserId(teams, userId)) {
    return res.status(400).json({ error: "Вы уже в команде. Сначала выйдите из текущей." })
  }

  const team = teams.find((t) => t.inviteCode === code)
  if (!team) return res.status(404).json({ error: "Команда не найдена" })

  team.members.push({
    userId,
    firstName: firstName || "",
    lastName: lastName || "",
    email: email || "",
    joinedAt: new Date().toISOString(),
  })
  saveTeams(teams)
  res.json({ ok: true, team })
})

router.post("/leave", (req, res) => {
  const userId = getUserId(req)
  if (!userId) return res.status(401).json({ error: "Не авторизован" })
  const teams = getTeams()
  const team = findTeamByUserId(teams, userId)
  if (!team) return res.status(404).json({ error: "Вы не в команде" })

  team.members = team.members.filter((m) => m.userId !== userId)
  const next = team.members.length
    ? teams.map((t) => (t.id === team.id ? team : t))
    : teams.filter((t) => t.id !== team.id)
  saveTeams(next)
  res.json({ ok: true })
})

export default router
