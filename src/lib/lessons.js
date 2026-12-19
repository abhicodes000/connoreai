import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { exists, readOptional, removeFile, walkFiles } from "./fs-safe.js"
import { parseFrontmatter } from "./frontmatter.js"
import { commitWrite } from "./mutate.js"
import { fromRoot } from "./paths.js"

export function lessonFile(lesson) {
  const files = lesson.files ? `\nfiles: ${lesson.files}` : ""
  const flagged = lesson.flagged ? `\nflagged: ${lesson.flagged}` : ""
  const stale = lesson.stale ? `\nstale: true` : ""
  return `---
title: ${one(lesson.title)}
type: lesson
tags: [lesson]
stack: project
status: ${lesson.status || "proposed"}
scope: ${lesson.scope || "project"}
trigger: ${one(lesson.trigger)}
mistake: ${one(lesson.mistake)}
fix: ${one(lesson.fix)}
evidence: ${one(lesson.evidence)}
confidence: ${lesson.confidence || "medium"}
source: ${lesson.source || "agent-inferred"}
last_seen: ${lesson.lastSeen || ""}${files}${flagged}${stale}
description: ${one(lesson.mistake)}
---

# ${one(lesson.title)}

Watch-out: ${one(lesson.mistake)}
Fix: ${one(lesson.fix)}
`
}

function one(value) {
  return String(value || "").replace(/\s+/g, " ").trim()
}

export function proposedDir(root) {
  return join(root, ".ctx", "mine", "lessons", "_proposed")
}

export function acceptedDir(root) {
  return join(root, ".ctx", "mine", "lessons")
}

export async function writeProposal(root, id, lesson, report) {
  const file = join(proposedDir(root), `${id}.md`)
  await commitWrite(file, lessonFile({ ...lesson, status: "proposed" }), report, fromRoot(root, file))
  return file
}

async function readLessonFile(file) {
  const text = await readFile(file, "utf8")
  const data = parseFrontmatter(text)
  if (!data || data.type !== "lesson") return null
  return {
    file,
    id: file.split(/[/\\]/).pop().replace(/\.md$/, ""),
    title: data.title || "",
    status: data.status || "",
    scope: data.scope || "project",
    trigger: data.trigger || "",
    mistake: data.mistake || "",
    fix: data.fix || "",
    evidence: data.evidence || "",
    confidence: data.confidence || "medium",
    source: data.source || "agent-inferred",
    files: data.files || "",
    lastSeen: data.last_seen || "",
    flagged: data.flagged || "",
    stale: data.stale === "true",
  }
}

export async function listProposals(root) {
  const lessons = []
  for (const file of await walkFiles(proposedDir(root))) {
    if (!file.endsWith(".md")) continue
    const lesson = await readLessonFile(file)
    if (lesson?.status === "proposed") lessons.push(lesson)
  }
  return lessons
}

export async function listAccepted(root) {
  const dir = acceptedDir(root)
  const lessons = []
  for (const file of await walkFiles(dir)) {
    if (!file.endsWith(".md")) continue
    if (file.includes(`${join("lessons", "_proposed")}`) || file.includes(`${join("lessons", "_rejected")}`)) continue
    const lesson = await readLessonFile(file)
    if (lesson?.status === "accepted") lessons.push(lesson)
  }
  return lessons
}

export async function moveProposal(root, id, status, report, edits = {}) {
  const source = join(proposedDir(root), `${id}.md`)
  if (!(await exists(source))) throw new Error(`No proposal "${id}".`)
  const current = await readLessonFile(source)
  const lesson = {
    ...current,
    ...edits,
    status,
    lastSeen: status === "accepted" ? new Date().toISOString().slice(0, 10) : current.lastSeen,
  }
  const destDir = status === "accepted" ? acceptedDir(root) : join(acceptedDir(root), "_rejected")
  const dest = join(destDir, `${id}.md`)
  await commitWrite(dest, lessonFile(lesson), report, fromRoot(root, dest))
  const previous = await readOptional(source)
  if (previous) {
    if (!report.dryRun) await removeFile(source)
    await report.record("removed", fromRoot(root, source), { previous })
  }
  return lesson
}

export function watchLine(lesson) {
  return `- ${lesson.trigger}: ${lesson.mistake} Fix: ${lesson.fix}`
}

export function selectLessons(lessons, changed, { limit = 5, budget = 400 } = {}) {
  const paths = changed.map((file) => file.replace(/\\/g, "/"))
  const ranked = []
  for (const lesson of lessons) {
    if (lesson.status !== "accepted" || lesson.stale) continue
    const files = String(lesson.files || "").split(",").map((file) => file.trim()).filter(Boolean)
    const trigger = String(lesson.trigger || "").toLowerCase()
    let score = 0
    for (const path of paths) {
      if (files.some((file) => path === file || path.endsWith(file))) score += 3
      else if (trigger && path.toLowerCase().includes(trigger.replace(/^when editing /, ""))) score += 1
    }
    if (score > 0) ranked.push({ lesson, score })
  }
  ranked.sort((a, b) => b.score - a.score || a.lesson.id.localeCompare(b.lesson.id))
  const chosen = []
  let used = 0
  for (const item of ranked) {
    if (chosen.length >= limit) break
    const cost = Math.max(1, Math.ceil(watchLine(item.lesson).length / 4))
    if (used + cost > budget) continue
    used += cost
    chosen.push(item.lesson)
  }
  return chosen
}

export function lessonBlock(lessons) {
  if (!lessons.length) return ""
  return `\nWatch-outs\n${lessons.map(watchLine).join("\n")}\n`
}

const DAY = 24 * 60 * 60 * 1000

export async function markLessonHealth(root, signals, report, now = new Date()) {
  for (const lesson of await listAccepted(root)) {
    const seen = Date.parse(lesson.lastSeen)
    const stale = Number.isFinite(seen) && now.getTime() - seen > 90 * DAY
    const recurring = signals.some((signal) => {
      if (signal.kind !== "failure" || !lesson.mistake) return false
      const at = Date.parse(signal.at)
      if (Number.isFinite(seen) && Number.isFinite(at) && at < seen) return false
      return String(signal.text || "").toLowerCase().includes(lesson.mistake.toLowerCase())
    })
    if (!stale && !recurring) continue
    if (Boolean(lesson.stale) === stale && (lesson.flagged === "recurring") === recurring) continue
    const next = { ...lesson, stale, flagged: recurring ? "recurring" : lesson.flagged }
    await commitWrite(lesson.file, lessonFile(next), report, fromRoot(root, lesson.file))
  }
}
