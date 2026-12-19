import { join } from "node:path"
import { mkdir, readdir, stat } from "node:fs/promises"
import { readFile } from "node:fs/promises"
import { readOptional, walkFiles } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { parseFrontmatter, today } from "./frontmatter.js"
import { ctxPath, fromRoot, toPosix } from "./paths.js"

const SEQ_ROOT = "sequences"

function isValidName(name) {
  return /^[a-z0-9_-]+$/.test(name)
}

export function sequenceDir(root, name) {
  return join(root, ".ctx", SEQ_ROOT, name)
}

async function dirExists(dir) {
  try {
    await stat(dir)
    return true
  } catch {
    return false
  }
}

export async function listSequences(root) {
  const dir = join(root, ".ctx", SEQ_ROOT)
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

export async function readSequence(root, name) {
  if (!isValidName(name)) throw new Error(`Invalid sequence name: ${name}`)
  const dir = sequenceDir(root, name)
  if (!(await dirExists(dir))) throw new Error(`Sequence "${name}" not found.`)

  const defFile = join(dir, "sequence.md")
  const defText = await readOptional(defFile)
  let definition = null
  if (defText) {
    const data = parseFrontmatter(defText.toString("utf8"))
    definition = {
      ...data,
      body: stripFrontmatter(defText.toString("utf8")),
    }
  }

  const stages = []
  for (const file of await walkFiles(dir)) {
    const rel = toPosix(file).replace(toPosix(dir) + "/", "")
    if (rel === "sequence.md") continue
    if (!rel.endsWith(".md")) continue
    const text = await readFile(file, "utf8")
    const data = parseFrontmatter(text)
    stages.push({
      file: rel,
      ...data,
      body: stripFrontmatter(text),
    })
  }
  stages.sort((a, b) => Number(a.stage || 0) - Number(b.stage || 0))

  return { name, definition, stages, dir: fromRoot(root, dir) }
}

export async function createSequence(root, name, description, report, options = {}) {
  const { dryRun = false } = options
  if (!isValidName(name)) throw new Error(`Invalid sequence name: ${name}`)
  const dir = sequenceDir(root, name)
  if (await dirExists(dir)) {
    report.add("skipped", `.ctx/${SEQ_ROOT}/${name}`)
    return { name, action: "skipped" }
  }
  if (!dryRun) await mkdir(dir, { recursive: true })

  const def = `---
title: ${name}
type: sequence
tags: [sequence, workflow]
source: user
updated: ${today()}
description: ${description || ""}
stages: 0
current_stage: 0
---

# ${name}

${description || ""}

## Stages

No stages defined yet.
`
  const defFile = join(dir, "sequence.md")
  const display = `.ctx/${SEQ_ROOT}/${name}/sequence.md`
  if (dryRun) {
    report.add("created", display)
    return { name, action: "would-create" }
  }
  await commitWrite(defFile, def, report, display)
  return { name, action: "created" }
}

export async function addStage(
  root,
  sequenceName,
  stageNumber,
  stageTitle,
  instructions,
  report,
  options = {}
) {
  const { dryRun = false } = options
  if (!isValidName(sequenceName)) throw new Error(`Invalid sequence name: ${sequenceName}`)
  if (!Number.isInteger(stageNumber) || stageNumber < 1) {
    throw new Error("Stage number must be a positive integer.")
  }
  const dir = sequenceDir(root, sequenceName)
  if (!(await dirExists(dir))) throw new Error(`Sequence "${sequenceName}" not found.`)

  const padded = String(stageNumber).padStart(2, "0")
  const slug = String(stageTitle || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/, "") || "stage"
  const fileName = `${padded}-${slug}.md`
  const file = join(dir, fileName)

  const existing = await readOptional(file)
  if (existing) {
    report.add("skipped", `.ctx/${SEQ_ROOT}/${sequenceName}/${fileName}`)
    return { sequenceName, stageNumber, file: fileName, action: "skipped" }
  }

  const stageDef = `---
title: ${stageTitle}
type: sequence-stage
sequence: ${sequenceName}
stage: ${stageNumber}
status: pending
inputs: []
outputs: []
depends_on: []
---

# ${stageTitle}

${instructions || ""}

## Inputs

None defined.

## Outputs

None defined.

## Completion

No completion criteria defined.
`

  const display = `.ctx/${SEQ_ROOT}/${sequenceName}/${fileName}`
  if (dryRun) {
    report.add("created", display)
    return { sequenceName, stageNumber, file: fileName, action: "would-create" }
  }
  await commitWrite(file, stageDef, report, display)

  await updateSequenceMeta(root, sequenceName, report, { dryRun })
  return { sequenceName, stageNumber, file: fileName, action: "created" }
}

async function updateSequenceMeta(root, sequenceName, report, options = {}) {
  const { dryRun = false } = options
  const seq = await readSequence(root, sequenceName)
  const defFile = join(sequenceDir(root, sequenceName), "sequence.md")
  const text = (await readFile(defFile, "utf8"))
  const data = parseFrontmatter(text) || {}
  const next = {
    ...data,
    stages: seq.stages.length,
    current_stage: seq.stages.length > 0 ? seq.stages[seq.stages.length - 1].stage || 0 : 0,
    updated: today(),
  }
  const nextText = serializeFrontmatter(next) + stripFrontmatter(text)
  const display = `.ctx/${SEQ_ROOT}/${sequenceName}/sequence.md`
  if (dryRun) {
    report.add("changed", display)
    return
  }
  await commitWrite(defFile, nextText, report, display)
}

export async function updateStageStatus(root, sequenceName, stageNumber, status, report, options = {}) {
  const { dryRun = false } = options
  const validStatuses = new Set(["pending", "in-progress", "done", "blocked"])
  if (!validStatuses.has(status)) {
    throw new Error(`Invalid status "${status}". Use: ${[...validStatuses].join(", ")}.`)
  }
  const seq = await readSequence(root, sequenceName)
  const stage = seq.stages.find((s) => Number(s.stage) === stageNumber)
  if (!stage) throw new Error(`Stage ${stageNumber} not found in sequence "${sequenceName}".`)

  const file = join(sequenceDir(root, sequenceName), stage.file)
  const text = (await readFile(file, "utf8"))
  const data = parseFrontmatter(text) || {}
  const next = { ...data, status, updated: today() }
  const nextText = serializeFrontmatter(next) + stripFrontmatter(text)
  const display = `.ctx/${SEQ_ROOT}/${sequenceName}/${stage.file}`
  if (dryRun) {
    report.add("changed", display)
    return { sequenceName, stageNumber, status, action: "would-change" }
  }
  await commitWrite(file, nextText, report, display)
  return { sequenceName, stageNumber, status, action: "changed" }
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
