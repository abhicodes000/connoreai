// One row per task. `match` is matched against entry paths. `skip` names areas
// the agent should not open for that task. Paths come from the installed library,
// so a task with nothing installed says so instead of inventing entries.
export const TASKS = [
  {
    title: "Frontend and design",
    match: ["/frontend/", "/design/", "/skills/frontend", "/skills/deslop"],
    skip: ["Backend and architecture", "Integrations"],
  },
  {
    title: "Backend and architecture",
    match: ["/backend/", "/skills/backend"],
    skip: ["Frontend and design", "Growth and web"],
  },
  {
    title: "Security and quality",
    match: ["/rules/security", "/rules/definition-of-done", "/build-deploy/testing", "/build-deploy/release", "/rules/error-handling", "/skills/security"],
    skip: ["Growth and web"],
  },
  {
    title: "Integrations",
    match: ["/integrations/", "/skills/integrations"],
    skip: ["Frontend and design"],
  },
  {
    title: "Growth and web",
    match: ["/frontend/seo", "/frontend/copy", "/skills/growth", "/skills/deslop"],
    skip: ["Backend and architecture"],
  },
  {
    title: "Workflow",
    match: ["/planning/", "/workflow/", "/blueprints/", "START.md", "/skills/workflow"],
    skip: [],
  },
]

const HEAD = `---
title: Routes
type: process
tags: [routes, index]
updated: 2026-12-07
description: Per-task read and skip lists. Skill files are ordinary entries.
---

# Routes

Read INDEX.md, then open one task below. A file under \`.ctx/skills/\` is a row like any other. Leave every Skip area closed.

`

export function renderRoutes(paths) {
  const blocks = TASKS.map((task) => {
    const hits = paths.filter((path) => task.match.some((part) => path.includes(part)))
    const first = hits.filter((path) => path.includes("/skills/deslop") || path.endsWith("/aesthetics/match.md") || path.endsWith("/design/rules.md"))
    const chosen = [...first, ...hits.filter((path) => !first.includes(path))].slice(0, 3)
    const read = chosen.length ? chosen.map((path) => `- \`${path}\``).join("\n") : "- none installed"
    const skip = task.skip.length ? `\nSkip: ${task.skip.join(", ")}.` : ""
    return `## ${task.title}\n\nRead:\n${read}${skip}`
  })
  return `${HEAD}${blocks.join("\n\n")}\n`
}
