import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, "..", "data")

const files = {
  users: path.join(DATA_DIR, "users.json"),
  cases: path.join(DATA_DIR, "cases.json"),
  materials: path.join(DATA_DIR, "materials.json"),
  teams: path.join(DATA_DIR, "teams.json"),
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
}

function read(fileKey, fallback) {
  ensureDir()
  const filePath = files[fileKey]
  if (!fs.existsSync(filePath)) {
    write(fileKey, fallback)
    return structuredClone(fallback)
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"))
}

function write(fileKey, data) {
  ensureDir()
  fs.writeFileSync(files[fileKey], JSON.stringify(data, null, 2), "utf8")
}

export function getUsers() {
  return read("users", [])
}

export function saveUsers(users) {
  write("users", users)
}

export function getCases() {
  return read("cases", [])
}

export function saveCases(cases) {
  write("cases", cases)
}

export function getMaterials() {
  return read("materials", {
    block1: "",
    block2: "",
    block3: "",
    activeCaseId: null,
  })
}

export function saveMaterials(materials) {
  write("materials", materials)
}

export function getTeams() {
  return read("teams", [])
}

export function saveTeams(teams) {
  write("teams", teams)
}
