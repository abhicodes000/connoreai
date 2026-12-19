import { join } from "node:path"
import { commitWrite } from "./mutate.js"
import { readOptional } from "./fs-safe.js"

const UPDATED = "2026-12-07"

function skill(name, title, description, body) {
  return {
    name: `${name}.md`,
    text: `---
title: ${title}
type: protocol
tags: [skill, ${name}]
source: library
updated: ${UPDATED}
description: ${description}
---

${body.trim()}
`,
  }
}

// Original task notes. Claude plugin skill text is not copied; references.md names those skills.
export function skillFiles() {
  return [
    skill(
      "frontend",
      "Frontend skill",
      "An ordinary entry for UI, layout, color, and component work.",
      `# Frontend skill

Open this the same way as any other row, when the task is a page, component, layout, or visual change.

1. Stay inside the Frontend and design task in \`.ctx/routes.md\`. Leave every Skip area closed.
2. Read the project style entry if it is installed. When color or aesthetic is unset, ask the owner before opening a palette profile.
3. Open the design rules and the one matched aesthetic entry. Do not mix two profiles and do not invent a hex value.
4. Open \`.ctx/skills/deslop.md\` before choosing a color, typeface, or layout the owner did not name.
5. Prefer the text spec over a reference image.

License: MIT. The frontend-design plugin skill is not stored here.`,
    ),
    skill(
      "backend",
      "Backend skill",
      "An ordinary entry for API, data, auth, and architecture work.",
      `# Backend skill

Open this the same way as any other row, when the task is an API, database, auth, or architecture change.

1. Stay inside the Backend and architecture task in \`.ctx/routes.md\`.
2. Read the installed backend entries named there, then anything they link.
3. Prefer a \`.ctx/mine/\` entry over the library entry when both cover the same decision.
4. Keep secrets out of entries. \`.ctx/vault/\` stays closed.

License: MIT. Wording is original.`,
    ),
    skill(
      "security",
      "Security skill",
      "An ordinary entry for auth, secrets, uploads, and release checks.",
      `# Security skill

Open this the same way as any other row, when the task is auth, sessions, secrets, uploads, or a release check.

1. Stay inside the Security and quality task in \`.ctx/routes.md\`.
2. Open the installed security, testing, and release entries named there.
3. If the Read list says none installed, say so. Do not invent a control.
4. Do not open \`.ctx/vault/\` to quote a credential into an entry or a reply.

License: MIT. Claude security plugin procedures are not stored here.`,
    ),
    skill(
      "integrations",
      "Integrations skill",
      "An ordinary entry for email, payments, webhooks, storage, and other third-party calls.",
      `# Integrations skill

Open this the same way as any other row, when the task adds or changes a third-party integration.

1. Stay inside the Integrations task in \`.ctx/routes.md\`.
2. Open the installed entry for that provider, including how failures and retries are handled.
3. Confirm the provider, the environment, and the secret location with the user before writing the call.
4. Do not put a live key in \`.ctx/\`.

License: MIT. Wording is original.`,
    ),
    skill(
      "growth",
      "Growth skill",
      "An ordinary entry for page copy, metadata, and search-facing content.",
      `# Growth skill

Open this the same way as any other row, when the task is page copy, titles, metadata, or search-facing content.

1. Stay inside the Growth and web task in \`.ctx/routes.md\`.
2. Open the installed copy and SEO entries named there.
3. Open \`.ctx/skills/deslop.md\` before writing a sentence the owner did not supply.
4. Keep claims tied to a source in the entry. Do not add a measured benefit that the entry does not state.

License: MIT. Wording is original.`,
    ),
    skill(
      "workflow",
      "Workflow skill",
      "An ordinary entry for planning, handoff, and checking the context folder.",
      `# Workflow skill

Open this the same way as any other row, when the task is a multi-step build, a handoff, or a check of the folder.

1. Read \`.ctx/START.md\`, then the Workflow task in \`.ctx/routes.md\`.
2. For a build, follow the installed plan or blueprint. Do not skip a failed gate.
3. When the session stops, run \`connore handoff\` with one sentence on what is unfinished.
4. To check the folder, run \`connore doctor\`, then \`connore lint\`, then \`connore graph\`. A clean run means the structure is intact.

License: MIT. Wording is original.`,
    ),
    skill(
      "deslop",
      "Deslop",
      "Refuse unasked AI defaults such as purple accents, gradient fills, and stock phrasing.",
      `# Deslop

Open this with the frontend or growth skill, before a color, a typeface, a layout, or a sentence the owner did not specify.

These read as generated. Do not use them unless the owner, or one installed profile in \`.ctx/library/design/aesthetics/\`, names them:

- Purple, violet, or indigo as the accent, including \`#7C3AED\`, \`#8B5CF6\`, \`#6366F1\`, and any purple-to-blue gradient.
- A gradient on the page, the headline, or a button.
- Inter, or a generic system sans, offered as the design. Use the typeface the project already loads.
- Glass panels, heavy blur, and a soft colored glow behind cards.
- Three equal cards in a row, each with a rounded icon, as the first section.
- Emoji standing in for icons.
- Stock phrasing: delve, leverage, robust, seamless, elevate, unlock, cutting-edge, "it's not X, it's Y", or a line that starts with "In today's".

A stated brand wins. If the owner asked for purple, use purple. Deslop only removes the default the model would have picked on its own.

License: MIT. Wording is original.`,
    ),
    skill(
      "references",
      "Claude skill names",
      "Name-only map from Claude plugin skills to the local skill to read first.",
      `# Claude skill names

These names are the Claude plugin skills. Their text is not stored here. The local file in the matching row is an ordinary entry. Open it when the task matches, the same way as any other row.

| Claude plugin skill | Local entry |
| --- | --- |
| frontend-design | \`.ctx/skills/frontend.md\` |
| claude-md-improver, skill-creator, skill-development, writing-rules, hook-development, command-development, plugin-structure, plugin-settings, agent-development | \`.ctx/skills/workflow.md\` |
| attack-surface-analysis, ci-review, claude-security, hosted, install-cli, threat-model | \`.ctx/skills/security.md\` |
| mcp-integration, build-mcp-app, build-mcp-server, build-mcpb, custom-connector | \`.ctx/skills/integrations.md\` |
| session-report, project-artifact, receipts | \`.ctx/skills/workflow.md\` |

Manufacturing, math, hardware, champion-kit, playground, and example plugin skills have no local procedure. Name the gap instead of reconstructing one.

License: MIT. Names only. Official skill text is not included.`,
    ),
  ]
}

export async function ensureSkills(root, report) {
  for (const skillFile of skillFiles()) {
    const file = join(root, ".ctx", "skills", skillFile.name)
    const display = `.ctx/skills/${skillFile.name}`
    if (await readOptional(file)) {
      report.add("skipped", display)
      continue
    }
    await commitWrite(file, skillFile.text, report, display)
  }
}
