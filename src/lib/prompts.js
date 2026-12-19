import { join } from "node:path"
import { commitWrite } from "./mutate.js"
import { readOptional } from "./fs-safe.js"

// One file per command. The description is what the agent matches against the moment.
const COMMANDS = [
  ["install", "Run connore install when the project has no .ctx folder. It writes the folder system, the knowledge graph, the skill notes, and these command prompts."],
  ["init", "Run connore init when .ctx exists and the curated library is not in .ctx/library yet, or when the user asks for the full package."],
  ["update", "Run connore update when library entries are stale and mine must stay untouched."],
  ["add", "Run connore add when the user drops a reference file that should enter mine."],
  ["edit", "Run connore edit when a user-owned entry in mine needs a change."],
  ["remove", "Run connore remove when the user wants a mine entry gone. Never remove library."],
  ["list", "Run connore list when you need the catalog and search would be too narrow."],
  ["index", "Run connore index after entries change and the table looks out of date."],
  ["search", "Run connore search before opening the library. Use --related for neighbors."],
  ["routes", "Run connore routes after update or add so the task table matches the library."],
  ["graph", "Run connore graph to refresh .ctx/GRAPH.md, then read that file for the folder architecture and the links between entries."],
  ["lint", "Run connore lint before calling an entry finished."],
  ["doctor", "Run connore doctor when setup fails or before trusting a fresh clone."],
  ["plan", "Run connore plan before writing code on a multi-step build."],
  ["log", "Run connore log when a decision, fix, or failure should survive the session."],
  ["handoff", "Run connore handoff when the session is ending or work is pausing."],
  ["hook", "Run connore hook only from the session start hook, not by hand mid-task."],
  ["undo", "Run connore undo when the last connore command wrote the wrong files."],
  ["packs", "Run connore packs when choosing which library to install."],
  ["learn", "Run connore learn when the same failure has shown up again."],
  ["review", "Run connore review when a proposed lesson is waiting."],
  ["memory", "Run connore memory when a note belongs to the project memory, not the journal."],
  ["catalog", "Run connore catalog when counting references the user captured."],
  ["stats", "Run connore stats when asked how often the layer is used."],
]

export function promptFiles() {
  return COMMANDS.map(([name, description]) => ({
    name: `${name}.md`,
    text: `---
title: ${name} command
type: protocol
tags: [prompt, ${name}]
source: library
updated: 2026-12-07
description: ${description}
---

# ${name} command

${description}

Run \`connore ${name}\` at that moment. Do not run it on every message. A person can run the same command. Read the matching rows from INDEX.md first when the command is search, routes, graph, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
`,
  }))
}

export async function ensurePrompts(root, report) {
  for (const prompt of promptFiles()) {
    const file = join(root, ".ctx", "prompts", prompt.name)
    const display = `.ctx/prompts/${prompt.name}`
    if (await readOptional(file)) {
      report.add("skipped", display)
      continue
    }
    await commitWrite(file, prompt.text, report, display)
  }
}
