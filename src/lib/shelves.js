import { join } from "node:path"
import { mkdir, readdir, stat } from "node:fs/promises"
import { readFile } from "node:fs/promises"
import { readOptional, walkFiles } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { parseFrontmatter, today } from "./frontmatter.js"
import { fromRoot, toPosix } from "./paths.js"

const SHELF_ROOT = "shelves"

function isValidName(name) {
  return /^[a-z0-9_-]+$/.test(name)
}

function isValidRecordId(id) {
  return /^[a-z0-9_-]+$/.test(id)
}

export function shelfDir(root, name) {
  return join(root, ".ctx", SHELF_ROOT, name)
}

async function dirExists(dir) {
  try {
    await stat(dir)
    return true
  } catch {
    return false
  }
}

export async function listShelves(root) {
  const dir = join(root, ".ctx", SHELF_ROOT)
  if (!(await dirExists(dir))) return []
  const entries = await readdir(dir, { withFileTypes: true })
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
}

function stripFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n")
  if (!normalized.startsWith("---")) return text
  const end = normalized.indexOf("\n---", 3)
  if (end === -1) return text
  return normalized.slice(end + 4).trimStart()
}

export async function readShelf(root, name) {
  if (!isValidName(name)) throw new Error(`Invalid shelf name: ${name}`)
  const dir = shelfDir(root, name)
  if (!(await dirExists(dir))) throw new Error(`Shelf "${name}" not found.`)

  const defFile = join(dir, "shelf.md")
  const defText = await readOptional(defFile)
  let definition = null
  if (defText) {
    const data = parseFrontmatter(defText.toString("utf8"))
    definition = {
      ...data,
      body: stripFrontmatter(defText.toString("utf8")),
    }
  }

  const records = []
  for (const file of await walkFiles(dir)) {
    const rel = toPosix(file).replace(toPosix(dir) + "/", "")
    if (rel === "shelf.md") continue
    if (!rel.endsWith(".md")) continue
    const text = await readFile(file, "utf8")
    const data = parseFrontmatter(text)
    records.push({
      id: data.id || rel.replace(/\.md$/, ""),
      file: rel,
      ...data,
      body: stripFrontmatter(text),
    })
  }
  records.sort((a, b) => (a.title || "").localeCompare(b.title || ""))

  return { name, definition, records, dir: fromRoot(root, dir) }
}

export async function createShelf(root, name, schema, report, options = {}) {
  const { dryRun = false } = options
  if (!isValidName(name)) throw new Error(`Invalid shelf name: ${name}`)
  const dir = shelfDir(root, name)
  if (await dirExists(dir)) {
    report.add("skipped", `.ctx/${SHELF_ROOT}/${name}`)
    return { name, action: "skipped" }
  }
  if (!dryRun) await mkdir(dir, { recursive: true })

  const def = `---
title: ${name}
type: shelf
tags: [shelf]
source: user
updated: ${today()}
description: ${schema ? `Shelf with ${schema} schema.` : ""}
schema: ${schema || "generic"}
record_count: 0
---

# ${name}

${schema ? `This shelf stores records following the ${schema} schema.` : "This shelf stores generic records."}

## Records

No records defined yet.
`
  const defFile = join(dir, "shelf.md")
  const display = `.ctx/${SHELF_ROOT}/${name}/shelf.md`
  if (dryRun) {
    report.add("created", display)
    return { name, action: "would-create" }
  }
  await commitWrite(defFile, def, report, display)
  return { name, action: "created" }
}

export async function addRecord(
  root,
  shelfName,
  recordId,
  fields,
  report,
  options = {}
) {
  const { dryRun = false } = options
  if (!isValidName(shelfName)) throw new Error(`Invalid shelf name: ${shelfName}`)
  if (!isValidRecordId(recordId)) throw new Error(`Invalid record id: ${recordId}`)
  const dir = shelfDir(root, shelfName)
  if (!(await dirExists(dir))) throw new Error(`Shelf "${shelfName}" not found.`)

  const file = join(dir, `${recordId}.md`)
  const existing = await readOptional(file)
  if (existing) {
    report.add("skipped", `.ctx/${SHELF_ROOT}/${shelfName}/${recordId}.md`)
    return { shelfName, recordId, action: "skipped" }
  }

  const title = fields.title || recordId
  const status = fields.status || "draft"
  const description = fields.description || ""

  const recordDef = `---
title: ${title}
type: shelf-record
shelf: ${shelfName}
id: ${recordId}
status: ${status}
source: user
updated: ${today()}
description: ${description}
---

# ${title}

${fields.body || ""}
`

  const display = `.ctx/${SHELF_ROOT}/${shelfName}/${recordId}.md`
  if (dryRun) {
    report.add("created", display)
    return { shelfName, recordId, action: "would-create" }
  }
  await commitWrite(file, recordDef, report, display)

  await updateShelfMeta(root, shelfName, report, { dryRun })
  return { shelfName, recordId, action: "created" }
}

async function updateShelfMeta(root, shelfName, report, options = {}) {
  const { dryRun = false } = options
  const shelf = await readShelf(root, shelfName)
  const defFile = join(shelfDir(root, shelfName), "shelf.md")
  const text = (await readFile(defFile, "utf8"))
  const data = parseFrontmatter(text) || {}
  const next = {
    ...data,
    record_count: shelf.records.length,
    updated: today(),
  }
  const nextText = serializeFrontmatter(next) + stripFrontmatter(text)
  const display = `.ctx/${SHELF_ROOT}/${shelfName}/shelf.md`
  if (dryRun) {
    report.add("changed", display)
    return
  }
  await commitWrite(defFile, nextText, report, display)
}

export async function updateRecordStatus(root, shelfName, recordId, status, report, options = {}) {
  const { dryRun = false } = options
  const validStatuses = new Set(["draft", "proposed", "accepted", "rejected", "superseded"])
  if (!validStatuses.has(status)) {
    throw new Error(`Invalid status "${status}". Use: ${[...validStatuses].join(", ")}.`)
  }
  const shelf = await readShelf(root, shelfName)
  const record = shelf.records.find((r) => r.id === recordId)
  if (!record) throw new Error(`Record "${recordId}" not found in shelf "${shelfName}".`)

  const file = join(shelfDir(root, shelfName), record.file)
  const text = (await readFile(file, "utf8"))
  const data = parseFrontmatter(text) || {}
  const next = { ...data, status, updated: today() }
  const nextText = serializeFrontmatter(next) + stripFrontmatter(text)
  const display = `.ctx/${SHELF_ROOT}/${shelfName}/${record.file}`
  if (dryRun) {
    report.add("changed", display)
    return { shelfName, recordId, status, action: "would-change" }
  }
  await commitWrite(file, nextText, report, display)
  return { shelfName, recordId, status, action: "changed" }
}

function serializeFrontmatter(data) {
  const lines = ["---"]
  for (const [key, value] of Object.entries(data)) {
    if (key === "body") continue
    if (Array.isArray(value)) {
      lines.push(`${key}: [${value.map((v) => String(v)).join(", ")}]`)
    } else {
      lines.push(`${key}: ${value}`)
    }
  }
  lines.push("---")
  return lines.join("\n") + "\n"
}
