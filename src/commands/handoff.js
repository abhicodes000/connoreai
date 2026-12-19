import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { today } from "../lib/frontmatter.js"
import { commitWrite } from "../lib/mutate.js"
import { planView } from "../lib/plan.js"
import { redactSecrets } from "../lib/secrets.js"
import { readGitSignals } from "../lib/gitlog.js"
import { changedFiles } from "../lib/gitlog.js"
import { listSequences, readSequence } from "../lib/sequences.js"
import { listShelves, readShelf } from "../lib/shelves.js"
import { listCatalogs } from "../lib/catalogs.js"

export async function handoff(root, note, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const planFile = await readOptional(join(root, ".ctx", "mine", "plan.md"))
  let next = "No plan."
  let planPhase = null
  let planDone = 0
  let planTotal = 0
  if (planFile) {
    const view = planView(planFile.toString("utf8"))
    next = view.next || "No open task."
    planPhase = view.phase || null
    planDone = view.done || 0
    planTotal = view.total || 0
  }
  const journal = await readOptional(join(root, ".ctx", "mine", "journal.md"))
  const recent = journal
    ? journal.toString("utf8").split("\n").filter((line) => line.startsWith("- ")).slice(-5)
    : []
  const safe = redactSecrets(String(note || "").trim())
  const changed = await changedFiles(root).catch(() => [])
  const sequences = []
  try {
    for (const name of await listSequences(root)) {
      const seq = await readSequence(root, name)
      sequences.push({ name, stages: seq.stages.map((s) => ({ stage: s.stage, title: s.title, status: s.status })) })
    }
  } catch {}
  const shelves = []
  try {
    for (const name of await listShelves(root)) {
      const shelf = await readShelf(root, name)
      shelves.push({ name, recordCount: shelf.records.length })
    }
  } catch {}
  const catalogs = await listCatalogs(root).catch(() => [])
  const text = `---
title: Session handoff
type: log
tags: [handoff, session]
source: user
description: Where the last session stopped. Read this before continuing the work.
---

# Session handoff

Written ${today()}.

## Project identity

Context directory: .ctx/
Plan phase: ${planPhase || "none"}
Plan progress: ${planDone}/${planTotal}

## Objective

${safe || "Not specified."}

## Current progress

Next: ${next}

## Sequences

${sequences.length ? sequences.map((s) => `- ${s.name}: ${s.stages.map((st) => `${st.stage}:${st.status}`).join(", ")}`).join("\n") : "None."}

## Shelves

${shelves.length ? shelves.map((s) => `- ${s.name}: ${s.recordCount} records`).join("\n") : "None."}

## Catalogs

${catalogs.length ? catalogs.map((c) => `- ${c}`).join("\n") : "None."}

## Files changed

${changed.length ? changed.map((f) => `- ${f}`).join("\n") : "None."}

## Recent log

${recent.length ? recent.join("\n") : "None."}

## Note

${safe || "None."}

## Recommended next action

${next}

## Verification status

Verified facts: Project structure and context entries listed above.
Assumptions: None recorded.
Unresolved questions: None recorded.
`
  await commitWrite(join(root, ".ctx", "mine", "handoff.md"), text, report, ".ctx/mine/handoff.md")
  return { next, note: safe, changed, sequences, shelves, catalogs }
}
