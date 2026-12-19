import { join } from "node:path"
import { readOptional } from "./fs-safe.js"
import { parseFrontmatter } from "./frontmatter.js"
import { packRoot } from "./paths.js"

const BLUEPRINT_DIRS = [
  join(packRoot, "packs", "nextjs-fullstack", "blueprints"),
  join(packRoot, "packs", "base", "planning"),
]

export function capText(text, budget) {
  if (!text) return ""
  const max = Math.max(0, budget) * 4
  if (text.length <= max) return text.endsWith("\n") ? text : `${text}\n`
  if (max < 8) return ""
  const cut = text.slice(0, max).replace(/\s+\S*$/, "").trimEnd()
  return cut ? `${cut}\n` : ""
}

export function parseBlueprint(text) {
  const normalized = text.replace(/\r\n/g, "\n")
  const data = parseFrontmatter(normalized) || {}
  const phases = []
  let current = null
  for (const line of normalized.split("\n")) {
    const heading = /^### Phase (\d+): (.+)$/.exec(line.trim())
    if (heading) {
      current = { number: Number(heading[1]), title: heading[2].trim(), tasks: [], acceptance: "", gate: "", entries: "" }
      phases.push(current)
      continue
    }
    if (!current) continue
    if (line.startsWith("- ")) current.tasks.push(line.slice(2).trim())
    else if (line.startsWith("Acceptance:")) current.acceptance = line.slice("Acceptance:".length).trim()
    else if (line.startsWith("Gate:")) current.gate = line.slice("Gate:".length).trim()
    else if (line.startsWith("Entries:")) current.entries = line.slice("Entries:".length).trim()
  }
  return { title: data.title || "Plan", phases }
}

export function renderPlan(name, blueprint) {
  const blocks = blueprint.phases.map((phase) => {
    const tasks = phase.tasks.map((task) => `- [ ] ${task}`).join("\n")
    const gate = phase.gate ? `Gate: [ ] ${phase.gate}` : ""
    return [`## Phase ${phase.number}: ${phase.title}`, tasks, phase.acceptance ? `Acceptance: ${phase.acceptance}` : "", gate, phase.entries ? `Entries: ${phase.entries}` : ""]
      .filter(Boolean)
      .join("\n")
  })
  const first = blueprint.phases[0]
  const next = first?.tasks[0] || first?.gate || "Review the plan"
  const phaseLine = first ? `${first.number}. ${first.title}` : "0. Scope"
  return `---
title: ${blueprint.title} plan
type: plan
tags: [plan]
blueprint: ${name}
description: Phase ${phaseLine}. Next: ${next}
---

# ${blueprint.title} plan

Current phase: ${phaseLine}
Next step: ${next}
Failed gate: none

## Current state
Phase ${phaseLine} is open. No task is done.

## Next step
${next}

${blocks.join("\n\n")}
`
}

export function planItems(text) {
  const items = []
  let phase = 0
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const heading = /^## Phase (\d+): /.exec(line)
    if (heading) {
      phase = Number(heading[1])
      continue
    }
    const task = /^- \[([ x])\] (.+)$/.exec(line)
    if (task) {
      items.push({ phase, kind: "task", done: task[1] === "x", text: task[2] })
      continue
    }
    const gate = /^Gate: \[([ x])\] (.+)$/.exec(line)
    if (gate) items.push({ phase, kind: "gate", done: gate[1] === "x", text: gate[2] })
  }
  return items
}

export function planView(text) {
  const data = parseFrontmatter(text) || {}
  const items = planItems(text)
  const open = items.find((item) => !item.done)
  const phaseItem = open || items.at(-1)
  const phaseHeading = phaseItem ? text.match(new RegExp(`^## Phase ${phaseItem.phase}: (.+)$`, "m")) : null
  const failed = items.find((item) => item.kind === "gate" && !item.done && items.some((other) => other.done && other.phase > item.phase))
  return {
    blueprint: data.blueprint || "",
    title: data.title || "Plan",
    phase: phaseHeading ? `${phaseItem.phase}. ${phaseHeading[1]}` : "0",
    next: open ? open.text : "Plan complete",
    failedGate: failed ? `Phase ${failed.phase}: ${failed.text}` : null,
    done: items.filter((item) => item.done).length,
    total: items.length,
  }
}

export function markTaskDone(text, query) {
  const needle = query.trim().toLowerCase()
  if (!needle) throw new Error("Name the task to mark done.")
  let flipped = false
  const next = text.replace(/\r\n/g, "\n").split("\n").map((line) => {
    if (flipped) return line
    const task = /^- \[ \] (.+)$/.exec(line)
    const gate = /^Gate: \[ \] (.+)$/.exec(line)
    const label = task?.[1] || gate?.[1]
    if (!label || !label.toLowerCase().includes(needle)) return line
    flipped = true
    return task ? `- [x] ${task[1]}` : `Gate: [x] ${gate[1]}`
  }).join("\n")
  if (!flipped) throw new Error(`No open task matches "${query}".`)
  const view = planView(next)
  return next
    .replace(/^Current phase: .*$/m, `Current phase: ${view.phase}`)
    .replace(/^Next step: .*$/m, `Next step: ${view.next}`)
    .replace(/^## Next step\n[\s\S]*?(?=\n## )/, () => `## Next step\n${view.next}\n`)
    .replace(/^Failed gate: .*$/m, `Failed gate: ${view.failedGate || "none"}`)
    .replace(/^description: .*$/m, `description: Phase ${view.phase}. Next: ${view.next}`)
}

export function planHookText(text, budget) {
  const view = planView(text)
  const lines = [
    "Read .ctx/START.md before new work.",
    `Current phase: ${view.phase}`,
    `Next step: ${view.next}`,
  ]
  if (view.failedGate) lines.push(`Failed gate: ${view.failedGate}`)
  return capText(`${lines.join("\n")}\n`, budget)
}

export async function readBlueprint(name) {
  for (const dir of BLUEPRINT_DIRS) {
    const file = join(dir, `${name}.md`)
    const data = await readOptional(file)
    if (data) return { file, text: data.toString("utf8") }
  }
  throw new Error(`Unknown blueprint "${name}".`)
}

