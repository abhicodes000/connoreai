---
name: connore-routes
description: Use at the start of a coding task to decide which .ctx entries to read and which to skip. Do not load the whole library.
allowed-tools: [Read, Bash]
---

# Routes

`.ctx/routes.md` is the task table. It is generated from the installed library.

1. Match the user's task to one heading: frontend and design, backend and architecture, security and quality, integrations, growth and web, or workflow.
2. Open the files under Read, and only those, plus anything they link.
3. Do not open a Skip area to be thorough. That is how token use grows without helping.
4. If the Read list says none installed, say so. Do not invent an entry.

Rebuild with `connore routes` after `connore update` or `connore add`.
