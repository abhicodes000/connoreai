import { join } from "node:path"
import { readOptional } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { redactSecrets } from "./secrets.js"

export const MEMORIES = [
  { id: "project", file: "project.md", title: "Project memory", description: "Notes saved with connore memory project." },
  { id: "architecture", file: "architecture.md", title: "Architecture memory", description: "Notes saved with connore memory architecture." },
  { id: "decision", file: "decision.md", title: "Decision memory", description: "Notes saved with connore memory decision." },
  { id: "agent", file: "agent.md", title: "Agent memory", description: "Notes saved with connore memory agent." },
  { id: "preferences", file: "preferences.md", title: "Developer preferences", description: "Notes saved with connore memory preferences." },
  { id: "task", file: "task.md", title: "Task context", description: "Notes saved with connore memory task." },
  { id: "knowledge", file: "knowledge.md", title: "Knowledge library", description: "Notes saved with connore memory knowledge." },
]

export function memoryById(id) {
  return MEMORIES.find((memory) => memory.id === id)
}

export function renderMemory(memory) {
  return `---
title: ${memory.title}
type: memory
tags: [memory, ${memory.id}]
source: user
description: ${memory.description}
---

# ${memory.title}
`
}

export async function appendMemory(root, id, text, report) {
  const memory = memoryById(id)
  if (!memory) {
    throw Object.assign(new Error(`Unknown memory "${id}". Use: ${MEMORIES.map((item) => item.id).join(", ")}.`), { exitCode: 2 })
  }
  const note = redactSecrets(String(text || "").trim())
  if (!note) throw Object.assign(new Error(`Usage: connore memory ${id} "text".`), { exitCode: 2 })
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const display = `.ctx/memory/${memory.file}`
  const file = join(root, ".ctx", "memory", memory.file)
  const current = await readOptional(file)
  const base = current ? current.toString("utf8") : renderMemory(memory)
  const stamp = new Date().toISOString().slice(0, 10)
  const next = `${base.replace(/\s*$/, "")}\n\n## ${stamp}\n\n${note}\n`
  await commitWrite(file, next, report, display)
  return memory
}
