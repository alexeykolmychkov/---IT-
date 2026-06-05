import * as local from "./localAuth.js"

const API = "/api"

function isNetworkError(err) {
  return (
    err instanceof TypeError
    || err.name === "AbortError"
    || err.message === "Failed to fetch"
    || err.message.includes("NetworkError")
    || err.message.includes("fetch")
  )
}

async function fetchJson(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers }
  const adminSecret = sessionStorage.getItem("adminSecret")
  if (adminSecret) headers["x-admin-secret"] = adminSecret

  const token = localStorage.getItem("token")
  if (token && !token.startsWith("local-")) {
    headers.Authorization = `Bearer ${token}`
  } else if (token?.startsWith("local-")) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || "Ошибка запроса")
    err.data = data
    err.status = res.status
    throw err
  }
  return data
}

async function request(path, options = {}) {
  const token = localStorage.getItem("token")
  if (token?.startsWith("local-")) {
    return runLocal(path, options)
  }

  try {
    return await fetchJson(path, options)
  } catch (err) {
    if (!isNetworkError(err)) throw err
    return runLocal(path, options)
  }
}

async function authWithLocal(path, options, localFn) {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2500)
    const data = await fetchJson(path, { ...options, signal: controller.signal })
    clearTimeout(timeout)
    return data
  } catch (err) {
    if (err.status === 409) throw err
    if (err.status && err.status >= 400 && err.status < 500 && !isNetworkError(err)) throw err
    return localFn()
  }
}

function runLocal(path, options) {
  const body = options.body ? JSON.parse(options.body) : {}
  const method = (options.method || "GET").toUpperCase()

  if (path === "/auth/register" && method === "POST") return local.register(body)
  if (path === "/auth/verify-email" && method === "POST") return local.verifyEmail(body)
  if (path === "/auth/send-2fa" && method === "POST") return local.send2fa(body)
  if (path === "/auth/verify-2fa" && method === "POST") return local.verify2fa(body)
  if (path === "/auth/login" && method === "POST") return local.login(body)
  if (path === "/auth/forgot-password" && method === "POST") return local.forgotPassword(body)
  if (path === "/auth/reset-password" && method === "POST") return local.resetPassword(body)
  if (path === "/auth/me" && method === "GET") return local.me()
  if (path === "/auth/profile" && method === "PUT") return local.updateProfile(body)
  if (path === "/cases" && method === "GET") return local.getCases()
  if (path === "/cases/register" && method === "POST") return local.registerCase(body)
  if (path === "/cases/leave" && method === "POST") return local.leaveCase(body)
  if (path === "/materials" && method === "GET") return local.getMaterials()
  if (path === "/teams/my" && method === "GET") return local.getMyTeam()
  if (path === "/teams/create" && method === "POST") return local.createTeam(body)
  if (path === "/teams/join" && method === "POST") return local.joinTeam(body)
  if (path === "/teams/leave" && method === "POST") return local.leaveTeam()
  if (path === "/admin/users" && method === "GET") return local.adminUsers()
  if (path === "/admin/cases" && method === "GET") return local.adminCases()
  if (path === "/admin/cases" && method === "PUT") return local.adminSaveCases(body.cases)
  if (path === "/admin/events" && method === "GET") return local.adminEvents()
  if (path === "/admin/events" && method === "PUT") return local.adminSaveEvents(body.events)
  if (path.startsWith("/admin/events/") && method === "DELETE") {
    return local.adminDeleteEvent(path.split("/").pop())
  }
  if (path.startsWith("/admin/cases/") && method === "DELETE") {
    return local.adminDeleteCase(path.split("/").pop())
  }
  if (path === "/admin/materials" && method === "GET") return local.adminMaterials()
  if (path === "/admin/materials" && method === "PUT") return local.adminSaveMaterials(body.materials)
  if (path.startsWith("/admin/users/") && method === "DELETE") {
    return local.adminDeleteUser(path.split("/").pop())
  }
  if (path === "/health" && method === "GET") return { ok: true, local: true }

  throw new Error("Сервер недоступен")
}

export const api = {
  health: () => request("/health"),
  register: (body) =>
    authWithLocal("/auth/register", { method: "POST", body: JSON.stringify(body) }, () => local.register(body)),
  verifyEmail: (body) =>
    authWithLocal("/auth/verify-email", { method: "POST", body: JSON.stringify(body) }, () => local.verifyEmail(body)),
  send2fa: (body) =>
    authWithLocal("/auth/send-2fa", { method: "POST", body: JSON.stringify(body) }, () => local.send2fa(body)),
  verify2fa: (body) =>
    authWithLocal("/auth/verify-2fa", { method: "POST", body: JSON.stringify(body) }, () => local.verify2fa(body)),
  login: (body) =>
    authWithLocal("/auth/login", { method: "POST", body: JSON.stringify(body) }, () => local.login(body)),
  forgotPassword: (body) =>
    authWithLocal("/auth/forgot-password", { method: "POST", body: JSON.stringify(body) }, () => local.forgotPassword(body)),
  resetPassword: (body) =>
    authWithLocal("/auth/reset-password", { method: "POST", body: JSON.stringify(body) }, () => local.resetPassword(body)),
  me: () => request("/auth/me"),
  updateProfile: (body) => request("/auth/profile", { method: "PUT", body: JSON.stringify(body) }),
  getCases: () => request("/cases"),
  registerCase: (body) => request("/cases/register", { method: "POST", body: JSON.stringify(body) }),
  leaveCase: (body) => request("/cases/leave", { method: "POST", body: JSON.stringify(body) }),
  getMaterials: () => request("/materials"),
  getMyTeam: () => request("/teams/my"),
  createTeam: (body) => request("/teams/create", { method: "POST", body: JSON.stringify(body) }),
  joinTeam: (body) => request("/teams/join", { method: "POST", body: JSON.stringify(body) }),
  leaveTeam: () => request("/teams/leave", { method: "POST", body: JSON.stringify({}) }),
  adminUsers: () => request("/admin/users"),
  adminCases: () => request("/admin/cases"),
  adminSaveCases: (cases) => request("/admin/cases", { method: "PUT", body: JSON.stringify({ cases }) }),
  adminDeleteCase: (id) => request(`/admin/cases/${id}`, { method: "DELETE" }),
  adminEvents: () => request("/admin/events"),
  adminSaveEvents: (events) => request("/admin/events", { method: "PUT", body: JSON.stringify({ events }) }),
  adminDeleteEvent: (id) => request(`/admin/events/${id}`, { method: "DELETE" }),
  adminMaterials: () => request("/admin/materials"),
  adminSaveMaterials: (materials) =>
    request("/admin/materials", { method: "PUT", body: JSON.stringify({ materials }) }),
  adminDeleteUser: (id) => request(`/admin/users/${id}`, { method: "DELETE" }),
}

export { local }
