const USERS_KEY = "cat_users"
const USERS_STORAGE_VERSION = "2"
const CASES_KEY = "cat_cases"
const EVENTS_KEY = "cat_events"
const CASE_REGS_KEY = "cat_case_regs"
const MATERIALS_KEY = "cat_materials"
const TEAMS_KEY = "cat_teams"
const PENDING_CODE_KEY = "cat_pending_code"

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, data) {
  localStorage.setItem(key, JSON.stringify(data))
}

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

function isValidConfirmationCode(code) {
  return /^\d{6}$/.test(String(code || "").trim())
}

if (localStorage.getItem("cat_users_version") !== USERS_STORAGE_VERSION) {
  localStorage.setItem(USERS_KEY, "[]")
  localStorage.removeItem("token")
  localStorage.setItem("cat_users_version", USERS_STORAGE_VERSION)
}

function genId() {
  return `u-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function hashPassword(pw) {
  return btoa(unescape(encodeURIComponent(pw)))
}

function getUsers() {
  return read(USERS_KEY, [])
}

function saveUsers(users) {
  write(USERS_KEY, users)
}

function defaultCases() {
  return []
}

function defaultEvents() {
  return []
}

function defaultCaseRegs() {
  return []
}

function normalizeEvents(events) {
  if (!Array.isArray(events)) return []
  return events
    .map((e, idx) => ({
      id: e?.id || `ev-${Date.now()}-${idx}`,
      title: String(e?.title || "").trim(),
      // В интерфейсе используем datetime-local, поэтому ожидаем строку ISO/локального формата.
      datetime: e?.datetime || e?.dateTime || e?.when || "",
      description: String(e?.description || "").trim(),
    }))
    .filter((e) => e.title || e.description || e.datetime)
}

function normalizeCases(cases) {
  if (!Array.isArray(cases)) return []
  return cases
    .map((c, idx) => ({
      id: c?.id || `case-${Date.now()}-${idx}`,
      eventId: c?.eventId || c?.event_id || null,
      title: String(c?.title || "").trim(),
      description: String(c?.description || "").trim(),
      capacity: Number.isFinite(Number(c?.capacity)) ? Number(c?.capacity) : 10,
    }))
    .filter((c) => c.id)
}

function readCaseRegs() {
  return read(CASE_REGS_KEY, defaultCaseRegs())
}

function writeCaseRegs(regs) {
  write(CASE_REGS_KEY, regs)
}

function getRegisteredCountMap() {
  const regs = readCaseRegs()
  const map = new Map()
  for (const r of regs) {
    if (!r?.caseId) continue
    map.set(r.caseId, (map.get(r.caseId) || 0) + 1)
  }
  return map
}

function getMyRegisteredCaseIds() {
  const userId = currentUserId()
  if (!userId) return new Set()
  const regs = readCaseRegs()
  return new Set(regs.filter((r) => r.userId === userId).map((r) => r.caseId))
}

function normalizeMaterials(materials) {
  if (Array.isArray(materials)) {
    return materials
      .map((item, idx) => ({
        id: item?.id || `mat-${Date.now()}-${idx}`,
        title: String(item?.title || "").trim(),
        content: String(item?.content || ""),
      }))
      .filter((item) => item.title || item.content)
  }

  if (materials && typeof materials === "object") {
    const legacyList = [materials.block1, materials.block2, materials.block3]
      .map((content, idx) => ({
        id: `mat-legacy-${idx + 1}`,
        title: `Блок ${idx + 1}`,
        content: String(content || ""),
      }))
      .filter((item) => item.content.trim())
    return legacyList
  }

  return []
}

function genInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

function getTeams() {
  return read(TEAMS_KEY, [])
}

function saveTeams(teams) {
  write(TEAMS_KEY, teams)
}

function findTeamByUserId(userId) {
  return getTeams().find((t) => t.members.some((m) => m.userId === userId))
}

function currentUserId() {
  const token = localStorage.getItem("token")
  return token?.startsWith("local-") ? token.replace("local-", "") : null
}

export function register(body) {
  const users = getUsers()
  if (users.some((u) => u.email.toLowerCase() === body.email.toLowerCase())) {
    const err = new Error("Пользователь уже существует")
    err.status = 409
    throw err
  }
  const emailCode = genCode()
  const user = {
    id: genId(),
    lastName: body.lastName,
    firstName: body.firstName,
    email: body.email,
    phone: body.phone || "",
    age: body.age || "",
    city: body.city || "",
    passwordHash: hashPassword(body.password),
    emailVerified: false,
    twoFactorVerified: false,
    emailCode,
    emailCodeExpires: Date.now() + 10 * 60 * 1000,
    twoFactorCode: null,
    twoFactorExpires: null,
    twoFactorChannel: null,
    createdAt: new Date().toISOString(),
    role: "user",
  }
  users.push(user)
  saveUsers(users)
  sessionStorage.setItem(PENDING_CODE_KEY, JSON.stringify({ userId: user.id, emailCode, type: "email" }))
  return { ok: true, userId: user.id, message: "Код сохранён локально", devCode: emailCode }
}

export function sendEmailCode({ userId }) {
  const users = getUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error("Пользователь не найден")

  const emailCode = genCode()
  user.emailCode = emailCode
  user.emailCodeExpires = Date.now() + 10 * 60 * 1000
  saveUsers(users)

  sessionStorage.setItem(PENDING_CODE_KEY, JSON.stringify({ userId: user.id, emailCode, type: "email" }))
  return { ok: true, message: `Код отправлен на ${user.email} (локально)`, devCode: emailCode }
}

export function verifyEmail({ userId, code }) {
  const users = getUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error("Пользователь не найден")
  if (!isValidConfirmationCode(code)) {
    throw new Error("Введите 6-значный код")
  }
  user.emailVerified = true
  user.emailCode = null
  saveUsers(users)
  return { ok: true }
}

export function send2fa({ userId, channel }) {
  const users = getUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error("Пользователь не найден")
  const code = genCode()
  user.twoFactorCode = code
  user.twoFactorExpires = Date.now() + 10 * 60 * 1000
  user.twoFactorChannel = channel === "phone" ? "phone" : "email"
  saveUsers(users)
  sessionStorage.setItem(PENDING_CODE_KEY, JSON.stringify({ userId, code, type: "2fa", channel: user.twoFactorChannel }))
  const dest = user.twoFactorChannel === "phone" ? "телефон" : "почту"
  return { ok: true, message: `Код отправлен на ${dest} (локально)`, devCode: code }
}

export function verify2fa({ userId, code }) {
  const users = getUsers()
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error("Пользователь не найден")
  if (!isValidConfirmationCode(code)) {
    throw new Error("Введите 6-значный код")
  }
  user.twoFactorVerified = true
  user.twoFactorCode = null
  saveUsers(users)
  const token = `local-${user.id}`
  localStorage.setItem("token", token)
  return {
    ok: true,
    token,
    user: pickUser(user),
  }
}

function pickUser(user) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    age: user.age,
    city: user.city,
  }
}

export function login({ email, password }) {
  const user = getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase())
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error("Неверная почта или пароль")
  }
  if (!user.emailVerified || !user.twoFactorVerified) {
    const err = new Error("Завершите регистрацию")
    err.data = {
      userId: user.id,
      needsEmail: !user.emailVerified,
      needs2fa: user.emailVerified && !user.twoFactorVerified,
    }
    throw err
  }
  const token = `local-${user.id}`
  localStorage.setItem("token", token)
  return { ok: true, token, user: pickUser(user) }
}

export function me() {
  const token = localStorage.getItem("token")
  if (!token?.startsWith("local-")) throw new Error("Не авторизован")
  const id = token.replace("local-", "")
  const user = getUsers().find((u) => u.id === id)
  if (!user) throw new Error("Не найден")
  return { user: pickUser(user) }
}

export function updateProfile(body) {
  const token = localStorage.getItem("token")
  const id = token?.replace("local-", "")
  const users = getUsers()
  const user = users.find((u) => u.id === id)
  if (!user) throw new Error("Не найден")
  Object.assign(user, {
    lastName: body.lastName ?? user.lastName,
    firstName: body.firstName ?? user.firstName,
    email: body.email ?? user.email,
    phone: body.phone ?? user.phone,
    age: body.age ?? user.age,
    city: body.city ?? user.city,
  })
  saveUsers(users)
  return { ok: true, user: pickUser(user) }
}

export function forgotPassword({ email }) {
  const users = getUsers()
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
  if (!user) return { ok: true, message: "Если почта найдена, код отправлен" }
  const resetCode = genCode()
  user.resetCode = resetCode
  user.resetCodeExpires = Date.now() + 10 * 60 * 1000
  saveUsers(users.map((u) => (u.id === user.id ? user : u)))
  sessionStorage.setItem(PENDING_CODE_KEY, JSON.stringify({ type: "reset", email, resetCode }))
  return { ok: true, message: "Код для сброса (локально)", devCode: resetCode }
}

export function resetPassword({ email, code, password }) {
  const users = getUsers()
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
  if (!user) throw new Error("Пользователь не найден")
  if (!isValidConfirmationCode(code)) {
    throw new Error("Введите 6-значный код")
  }
  user.passwordHash = hashPassword(password)
  user.resetCode = null
  user.resetCodeExpires = null
  saveUsers(users)
  return { ok: true, message: "Пароль обновлён" }
}

export function getCases() {
  const events = normalizeEvents(read(EVENTS_KEY, defaultEvents()))
  const eventsById = new Map(events.map((e) => [e.id, e]))

  const normalizedCases = normalizeCases(read(CASES_KEY, defaultCases()))
  const registeredCountMap = getRegisteredCountMap()
  const myIds = getMyRegisteredCaseIds()

  const cases = normalizedCases.map((c) => {
    const registered = registeredCountMap.get(c.id) || 0
    const capacity = Number.isFinite(Number(c.capacity)) ? Number(c.capacity) : 10
    const freeSpots = Math.max(0, capacity - registered)
    const event = c.eventId ? eventsById.get(c.eventId) || null : null

    return {
      ...c,
      capacity,
      registered,
      freeSpots,
      registeredByMe: myIds.has(c.id),
      event,
    }
  })

  return { cases }
}

export function getMaterials() {
  const stored = read(MATERIALS_KEY, [])
  return {
    materials: normalizeMaterials(stored),
  }
}

export function adminUsers() {
  return {
    users: getUsers().map((u) => ({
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
    })),
  }
}

export function adminCases() {
  return getCases()
}

export function adminSaveCases(cases) {
  const normalized = normalizeCases(cases)
  write(CASES_KEY, normalized)
  return { ok: true, cases: getCases().cases }
}

export function adminDeleteCase(id) {
  const cases = normalizeCases(read(CASES_KEY, [])).filter((c) => c.id !== id)
  write(CASES_KEY, cases)

  const regs = readCaseRegs().filter((r) => r.caseId !== id)
  writeCaseRegs(regs)

  return { ok: true, cases: getCases().cases }
}

export function adminEvents() {
  return { events: normalizeEvents(read(EVENTS_KEY, defaultEvents())) }
}

export function adminSaveEvents(events) {
  const normalized = normalizeEvents(events)
  write(EVENTS_KEY, normalized)
  return { ok: true, events: normalizeEvents(normalized) }
}

export function adminDeleteEvent(id) {
  const events = normalizeEvents(read(EVENTS_KEY, defaultEvents())).filter((e) => e.id !== id)
  write(EVENTS_KEY, events)

  // Освобождаем кейсы, привязанные к удаленному событию
  const cases = normalizeCases(read(CASES_KEY, defaultCases())).map((c) => (c.eventId === id ? { ...c, eventId: null } : c))
  write(CASES_KEY, cases)

  return { ok: true, events }
}

export function registerCase({ caseId }) {
  const userId = currentUserId()
  if (!userId) throw new Error("Не авторизован")
  if (!caseId) throw new Error("Укажите кейс")

  const normalizedCases = normalizeCases(read(CASES_KEY, defaultCases()))
  const target = normalizedCases.find((c) => c.id === caseId)
  if (!target) throw new Error("Кейс не найден")

  const regs = readCaseRegs()
  if (regs.some((r) => r.userId === userId && r.caseId === caseId)) {
    return { ok: true }
  }

  const registered = getRegisteredCountMap().get(caseId) || 0
  const capacity = Number.isFinite(Number(target.capacity)) ? Number(target.capacity) : 10
  if (registered >= capacity) {
    throw new Error("Нет свободных мест")
  }

  regs.push({ userId, caseId, createdAt: new Date().toISOString() })
  writeCaseRegs(regs)
  return { ok: true }
}

export function leaveCase({ caseId }) {
  const userId = currentUserId()
  if (!userId) throw new Error("Не авторизован")
  if (!caseId) throw new Error("Укажите кейс")

  const regs = readCaseRegs().filter((r) => !(r.userId === userId && r.caseId === caseId))
  writeCaseRegs(regs)
  return { ok: true }
}

export function getMyTeam() {
  const userId = currentUserId()
  if (!userId) throw new Error("Не авторизован")
  return { team: findTeamByUserId(userId) || null }
}

export function createTeam(body) {
  const userId = currentUserId()
  if (!userId) throw new Error("Не авторизован")
  if (!body.name?.trim()) throw new Error("Укажите название команды")
  if (findTeamByUserId(userId)) throw new Error("Вы уже состоите в команде")
  const team = {
    id: `team-${Date.now()}`,
    name: body.name.trim(),
    description: (body.description || "").trim(),
    ownerId: userId,
    inviteCode: genInviteCode(),
    members: [{
      userId,
      firstName: body.firstName || "",
      lastName: body.lastName || "",
      email: body.email || "",
      joinedAt: new Date().toISOString(),
    }],
    createdAt: new Date().toISOString(),
  }
  const teams = getTeams()
  teams.push(team)
  saveTeams(teams)
  return { ok: true, team }
}

export function joinTeam(body) {
  const userId = currentUserId()
  if (!userId) throw new Error("Не авторизован")
  const code = (body.inviteCode || "").trim().toUpperCase()
  if (!code) throw new Error("Введите код приглашения")
  if (findTeamByUserId(userId)) throw new Error("Вы уже в команде")
  const teams = getTeams()
  const team = teams.find((t) => t.inviteCode === code)
  if (!team) throw new Error("Команда не найдена")
  team.members.push({
    userId,
    firstName: body.firstName || "",
    lastName: body.lastName || "",
    email: body.email || "",
    joinedAt: new Date().toISOString(),
  })
  saveTeams(teams)
  return { ok: true, team }
}

export function leaveTeam() {
  const userId = currentUserId()
  if (!userId) throw new Error("Не авторизован")
  const teams = getTeams()
  const team = findTeamByUserId(userId)
  if (!team) throw new Error("Вы не в команде")
  team.members = team.members.filter((m) => m.userId !== userId)
  const next = team.members.length
    ? teams.map((t) => (t.id === team.id ? team : t))
    : teams.filter((t) => t.id !== team.id)
  saveTeams(next)
  return { ok: true }
}

export function adminMaterials() {
  return getMaterials()
}

export function adminSaveMaterials(materials) {
  const normalized = normalizeMaterials(materials)
  write(MATERIALS_KEY, normalized)
  return { ok: true, materials: read(MATERIALS_KEY, normalized) }
}

export function adminDeleteUser(id) {
  saveUsers(getUsers().filter((u) => u.id !== id))
  return { ok: true }
}

export function getPendingDevCode() {
  try {
    const raw = sessionStorage.getItem(PENDING_CODE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
