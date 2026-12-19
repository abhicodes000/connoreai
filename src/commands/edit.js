import { join, relative, resolve } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { today } from "../lib/frontmatter.js"
import { rebuildIndex } from "../lib/index.js"
import { commitRemove, commitWrite } from "../lib/mutate.js"
import { ctxPath } from "../lib/paths.js"
import { secretHits } from "../lib/secrets.js"

function mineFile(root, input) {
  const clean = String(input || "").replace(/\\/g, "/").replace(/^\.ctx\//, "").replace(/^\.\//, "")
  if (!clean.startsWith("mine/") || clean.includes("..") || !clean.endsWith(".md")) {
    throw new Error("Path must be a markdown file under mine/, for example mine/notes.md.")
  }
  const target = resolve(root, ".ctx", ...clean.split("/"))
  const rel = relative(ctxPath(root, "mine"), target)
  if (rel.startsWith("..") || rel.split(/[/\\]/).includes("..")) {
    throw new Error("Path must stay inside .ctx/mine/.")
  }
  return { target, display: `.ctx/${clean}` }
}

function setField(text, key, value) {
  const line = `${key}: ${value}`
  const pattern = new RegExp(`^${key}:.*$`, "m")
  if (pattern.test(text)) return text.replace(pattern, line)
  return text.replace(/\n---/, `\n${line}\n---`)
}

function renderNew({ title, description, tags, text }) {
  return `---
title: ${title}
type: doc
tags: [${tags || "user"}]
source: user
updated: ${today()}
description: ${description}
---

# ${title}

${text || "User entry."}
`
}

export async function edit(root, input, flags, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  if (!flags.title && !flags.description && !flags.tags && !flags.text) {
    throw Object.assign(new Error("Pass --title, --description, --tags, or --text."), { exitCode: 2 })
  }
  const { target, display } = mineFile(root, input)
  const current = await readOptional(target)
  let next
  if (!current) {
    const title = flags.title || input.split("/").pop().replace(/\.md$/, "")
    next = renderNew({
      title,
      description: flags.description || "User entry.",
      tags: flags.tags,
      text: flags.text,
    })
  } else {
    next = current.toString("utf8")
    if (flags.title) next = setField(next, "title", flags.title)
    if (flags.description) next = setField(next, "description", flags.description)
    if (flags.tags) next = setField(next, "tags", `[${flags.tags}]`)
    if (flags.text) {
      const end = next.indexOf("\n---", 3)
      if (end === -1) throw new Error("The entry has no frontmatter to keep.")
      const title = flags.title || (next.match(/^title:\s*(.*)$/m)?.[1] ?? "Entry")
      next = `${next.slice(0, end + 4)}\n\n# ${title}\n\n${flags.text.trim()}\n`
    }
    next = setField(next, "updated", today())
  }
  const hits = secretHits(next)
  if (hits.length) throw new Error(`Refusing to write ${display} because it looks like a secret (${hits.join(", ")}).`)
  await commitWrite(target, next, report, display)
  await rebuildIndex(root, report)
  return { path: display }
}

export async function remove(root, input, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const { target, display } = mineFile(root, input)
  if (!(await readOptional(target))) throw new Error(`No entry at ${display}.`)
  await commitRemove(target, report, display)
  await rebuildIndex(root, report)
  return { path: display }
}
