import { join } from "node:path"
import { mkdir, readdir, stat } from "node:fs/promises"
import { readFile } from "node:fs/promises"
import { readOptional, walkFiles } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { parseFrontmatter, today } from "./frontmatter.js"
import { fromRoot, toPosix } from "./paths.js"

const CATALOG_ROOT = "catalogs"

function isValidName(name) {
  return /^[a-z0-9_-]+$/.test(name)
}

export function catalogDir(root) {
  return join(root, ".ctx", CATALOG_ROOT)
}

export function catalogFile(root, name) {
  return join(catalogDir(root), `${name}.md`)
}

async function dirExists(dir) {
  try {
    await stat(dir)
    return true
  } catch {
    return false
  }
}

export async function listCatalogs(root) {
  const dir = catalogDir(root)
  if (!(await dirExists(dir))) return []
  const entries = await readdir(dir, { withFileTypes: true })
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".md"))
    .map((e) => e.name.replace(/\.md$/, ""))
    .sort()
}

function stripFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n")
  if (!normalized.startsWith("---")) return text
  const end = normalized.indexOf("\n---", 3)
  if (end === -1) return text
  return normalized.slice(end + 4).trimStart()
}

export async function readCatalog(root, name) {
  if (!isValidName(name)) throw new Error(`Invalid catalog name: ${name}`)
  const file = catalogFile(root, name)
  const text = await readOptional(file)
  if (!text) throw new Error(`Catalog "${name}" not found.`)
  const data = parseFrontmatter(text.toString("utf8"))
  return {
    name,
    ...data,
    body: stripFrontmatter(text.toString("utf8")),
    path: fromRoot(root, file),
  }
}

export async function createCatalog(root, name, description, report, options = {}) {
  const { dryRun = false } = options
  if (!isValidName(name)) throw new Error(`Invalid catalog name: ${name}`)
  const file = catalogFile(root, name)
  if (await readOptional(file)) {
    report.add("skipped", `.ctx/${CATALOG_ROOT}/${name}.md`)
    return { name, action: "skipped" }
  }
  if (!dryRun) await mkdir(catalogDir(root), { recursive: true })

  const def = `---
title: ${name}
type: catalog
tags: [catalog]
source: user
updated: ${today()}
description: ${description || ""}
---

# ${name}

${description || ""}

## Context

This catalog routes agents to relevant context without loading every underlying file.

## Entries

No entries defined yet.
`
  const display = `.ctx/${CATALOG_ROOT}/${name}.md`
  if (dryRun) {
    report.add("created", display)
    return { name, action: "would-create" }
  }
  await commitWrite(file, def, report, display)
  return { name, action: "created" }
}

export async function addCatalogEntry(
  root,
  catalogName,
  entryId,
  fields,
  report,
  options = {}
) {
  const { dryRun = false } = options
  if (!isValidName(catalogName)) throw new Error(`Invalid catalog name: ${catalogName}`)
  if (!isValidName(entryId)) throw new Error(`Invalid entry id: ${entryId}`)
  const file = catalogFile(root, catalogName)
  const text = await readOptional(file)
  if (!text) throw new Error(`Catalog "${catalogName}" not found.`)

  const current = text.toString("utf8")
  const data = parseFrontmatter(current) || {}
  const body = stripFrontmatter(current)

  // Check if entry already exists in body
  const entryMarker = `### ${entryId}`
  if (body.includes(entryMarker)) {
    report.add("skipped", `.ctx/${CATALOG_ROOT}/${catalogName}.md#${entryId}`)
    return { catalogName, entryId, action: "skipped" }
  }

  const entry = `
### ${entryId}

- Path: ${fields.path || ""}
- When: ${fields.when || ""}
- Relationship: ${fields.relationship || "related_to"}
- Generated: ${fields.generated === true ? "yes" : "no"}
- Description: ${fields.description || ""}

`

  const next = current.trimEnd() + "\n" + entry + "\n"
  const display = `.ctx/${CATALOG_ROOT}/${catalogName}.md`
  if (dryRun) {
    report.add("changed", display)
    return { catalogName, entryId, action: "would-change" }
  }
  await commitWrite(file, next, report, display)
  return { catalogName, entryId, action: "changed" }
}

export function catalogEntryFromSequence(root, seqName, stageNum, stageTitle) {
  return {
    id: `seq-${seqName}-${String(stageNum).padStart(2, "0")}`,
    path: `.ctx/sequences/${seqName}/${String(stageNum).padStart(2, "0")}-${slugify(stageTitle)}.md`,
    when: `Working on stage ${stageNum} of sequence "${seqName}"`,
    relationship: "produces",
    generated: false,
    description: stageTitle,
  }
}

export function catalogEntryFromShelf(root, shelfName, recordId, recordTitle) {
  return {
    id: `shelf-${shelfName}-${recordId}`,
    path: `.ctx/shelves/${shelfName}/${recordId}.md`,
    when: `Working in the ${shelfName} shelf`,
    relationship: "belongs_to",
    generated: false,
    description: recordTitle,
  }
}

function slugify(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/, "")
}
