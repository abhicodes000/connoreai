import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { walkFiles } from "./fs-safe.js"
import { parseFrontmatter } from "./frontmatter.js"
import { ctxPath, packRoot, toPosix, fromRoot } from "./paths.js"
import { buildGraph } from "./graph.js"
import { entryVisible } from "./index.js"
import { secretHits } from "./secrets.js"

// The brief's list, plus the three the shipped packs already use
// (eval, protocol, workflow). Renaming those would rewrite shipped entries.
export const ENTRY_TYPES = new Set([
  "guide",
  "rule",
  "anti-pattern",
  "playbook",
  "blueprint",
  "process",
  "template",
  "design-token",
  "component",
  "screenshot",
  "flow",
  "doc",
  "plan",
  "log",
  "eval",
  "protocol",
  "workflow",
])

const STALE_DAYS = 180

// Entries that are appended to over the life of the project.
const LIVING = new Set(["plan", "log"])

const REQUIRED = ["title", "type", "tags", "stack", "status", "verified", "description"]
const HEADINGS = [
  "Use when",
  "Default",
  "Use instead when",
  "Never",
  "Why",
  "Steps",
  "Done when",
  "Example",
  "Common mistakes",
  "Sources",
]

function section(text, heading) {
  const normalized = text.replace(/\r\n/g, "\n")
  const marker = `## ${heading}\n`
  const start = normalized.indexOf(marker)
  if (start === -1) return ""
  const rest = normalized.slice(start + marker.length)
  // A following ### heading is part of this section. The next ## heading ends it.
  const next = rest.search(/\n## (?!#)/)
  return (next === -1 ? rest : rest.slice(0, next)).trim()
}

export function lintText(file, text) {
  const problems = []
  const data = parseFrontmatter(text)
  if (!data) {
    problems.push(`${file}: missing frontmatter`)
    return problems
  }
  if (!data.status) return problems
  for (const key of REQUIRED) {
    if (data[key] === undefined || data[key] === "" && key !== "verified") problems.push(`${file}: frontmatter ${key} is empty`)
  }
  if (data.status !== "draft" && data.status !== "reviewed") problems.push(`${file}: status must be draft or reviewed`)
  if (data.status !== "reviewed") return problems
  if (data.type === "blueprint") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.verified || "")) problems.push(`${file}: verified must be YYYY-MM-DD`)
    for (const heading of ["Summary", "Capabilities", "Reference architecture", "Data model starter", "Integrations", "Phases", "Gate", "Pitfalls", "Confirm with user", "Entries to load"]) {
      if (!section(text, heading)) problems.push(`${file}: empty or missing ${heading}`)
    }
    return problems
  }
  const lines = text.split(/\r?\n/).length
  if (lines > 60) problems.push(`${file}: ${lines} lines, reviewed entries stay under 60`)
  if (text.includes("TODO")) problems.push(`${file}: reviewed entries cannot contain TODO`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.verified || "")) problems.push(`${file}: verified must be YYYY-MM-DD`)
  if (!/^license:/im.test(text)) problems.push(`${file}: missing a license line`)
  for (const heading of HEADINGS) {
    if (!section(text, heading)) problems.push(`${file}: empty or missing ${heading}`)
  }
  return problems
}

function entryDate(data) {
  const raw = data.verified || data.updated || ""
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null
}

function daysSince(date, now) {
  return Math.floor((now - Date.parse(`${date}T00:00:00Z`)) / 86400000)
}

export function lintEntry(path, text, options = {}) {
  const now = options.now ?? Date.now()
  const staleDays = options.staleDays ?? STALE_DAYS
  const errors = []
  const warnings = []
  const data = parseFrontmatter(text)
  if (!data) {
    errors.push(`${path}: missing frontmatter`)
    return { errors, warnings, data: null }
  }
  const description = String(data.description || "").trim()
  if (!description) errors.push(`${path}: description is empty`)
  else if (description === "TODO" || description.length < 12) {
    errors.push(`${path}: description is a stub, say when to load this entry`)
  }
  if (!data.type) errors.push(`${path}: type is empty`)
  else if (!ENTRY_TYPES.has(String(data.type))) {
    errors.push(`${path}: type "${data.type}" is not an allowed entry type`)
  }
  const hits = secretHits(text)
  if (hits.length) errors.push(`${path}: looks like a secret (${hits.join(", ")})`)

  // plan.md and journal.md grow as the project runs, so neither a length cap
  // nor a verified date applies to them.
  if (!LIVING.has(String(data.type))) {
    const lines = text.split(/\r?\n/).length
    if (lines > (options.maxLines ?? 60)) warnings.push(`${path}: ${lines} lines, entries read better under 60`)
    const date = entryDate(data)
    if (!date) warnings.push(`${path}: no verified date`)
    else if (daysSince(date, now) > staleDays) warnings.push(`${path}: verified ${date}, older than ${staleDays} days`)
  }
  return { errors, warnings, data }
}

export async function lintProject(root, options = {}) {
  const errors = []
  const warnings = []
  const titles = new Map()

  const files = []
  for (const dir of ["library", "mine", "memory"]) files.push(...(await walkFiles(ctxPath(root, dir))))
  const present = new Set(files)

  {
    for (const file of files) {
      const path = toPosix(fromRoot(root, file))
      if (!file.endsWith(".md")) {
        const twin = `${file.replace(/\.[^.]+$/, "")}.md`
        if (!present.has(twin) && !file.endsWith(".gitkeep")) {
          errors.push(`${path}: no text entry beside this file, add ${toPosix(fromRoot(root, twin))}`)
        }
        continue
      }
      const text = await readFile(file, "utf8")
      const data = parseFrontmatter(text)
      // A markdown file with no frontmatter is still a problem to report; only
      // hide the ones entryVisible excludes on purpose (vault, proposals).
      if (data && !entryVisible(data, file, options)) continue
      if (!data && /\/(_proposed|_rejected|vault)\//.test(toPosix(path))) continue
      const result = lintEntry(path, text, options)
      errors.push(...result.errors)
      warnings.push(...result.warnings)
      const title = String(result.data?.title || "").trim().toLowerCase()
      if (!title) continue
      if (titles.has(title)) errors.push(`${path}: duplicate title, also used by ${titles.get(title)}`)
      else titles.set(title, path)
    }
  }

  const { broken } = await buildGraph(root, options)
  errors.push(...broken)
  return { errors: errors.sort(), warnings: warnings.sort() }
}

export async function lintPacks() {
  const root = join(packRoot, "packs")
  const files = (await walkFiles(root)).filter((file) => file.endsWith(".md") && !file.endsWith("CONTRIBUTING.md"))
  const problems = []
  for (const file of files) {
    const text = await readFile(file, "utf8")
    problems.push(...lintText(toPosix(fromRoot(packRoot, file)), text))
  }
  return problems
}
