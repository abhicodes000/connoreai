---
title: Workflow skill
type: protocol
tags: [skill, workflow]
source: library
updated: 2026-12-07
description: An ordinary entry for planning, handoff, and checking the context folder.
---

# Workflow skill

Open this the same way as any other row, when the task is a multi-step build, a handoff, or a check of the folder.

1. Read `.ctx/START.md`, then the Workflow task in `.ctx/routes.md`.
2. For a build, follow the installed plan or blueprint. Do not skip a failed gate.
3. When the session stops, run `connore handoff` with one sentence on what is unfinished.
4. To check the folder, run `connore doctor`, then `connore lint`, then `connore graph`. A clean run means the structure is intact.

License: MIT. Wording is original.
