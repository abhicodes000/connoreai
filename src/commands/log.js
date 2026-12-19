import { readOptional } from "../lib/fs-safe.js"
import { join } from "node:path"
import { appendSignal } from "../lib/signals.js"
import { redactSecrets } from "../lib/secrets.js"
import { today } from "../lib/frontmatter.js"
import { commitWrite } from "../lib/mutate.js"

const KINDS = new Set(["fix", "decision", "failure", "note"])

const JOURNAL_HEAD = `---
title: Journal
type: log
tags: [journal]
source: user
description: Dated decisions, fixes and failures recorded with connore log.
---

# Journal
`

export async function appendJournal(root, kind, text, files, report) {
  const file = join(root, ".ctx", "mine", "journal.md")
  const current = await readOptional(file)
  const body = current ? current.toString("utf8").replace(/\s*$/, "\n") : JOURNAL_HEAD
  const suffix = files.length ? ` (${files.join(", ")})` : ""
  const next = `${body}\n- ${today()} ${kind}: ${text}${suffix}\n`
  await commitWrite(file, next, report, ".ctx/mine/journal.md")
}

export async function log(root, kind, text, flags, report) {
  if (!KINDS.has(kind) || !text) {
    throw Object.assign(new Error('Usage: connore log <decision|fix|failure|note> "text".'), { exitCode: 2 })
  }
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const files = flags.files ? flags.files.split(",").map((file) => file.trim()).filter(Boolean) : []
  const safe = redactSecrets(text)
  await appendSignal(
    root,
    {
      at: new Date().toISOString(),
      kind,
      text: safe,
      files,
      source: "log",
    },
    report,
  )
  await appendJournal(root, kind, safe, files, report)
}
