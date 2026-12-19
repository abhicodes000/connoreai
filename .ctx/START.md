---
title: Start
type: protocol
tags: [planning]
source: library
updated: 2026-11-19
description: Read this first before any new project or feature.
---

# START: read this first for any new project or feature
1. Classify: state in one sentence what is being built, and pick a blueprint
   from .ctx/library/blueprints/. If none fits, say so and use
   base/workflow/idea-to-spec.md.
2. Ask: put at most 5 questions to the user, covering only items the
   blueprint marks "confirm with user" (audience, must-have features, auth,
   payments, deadline). Never invent business requirements.
3. Plan: write .ctx/mine/plan.md from the blueprint (phases, tasks,
   acceptance criteria, gates, risks), under 150 lines. Show it to the user
   and wait for approval.
4. Execute one phase at a time. For each task, load only the entries the
   blueprint lists for it.
5. Gate: at the end of every phase run its gate. If a gate fails, fix it
   before moving on. Never skip or weaken a gate.
6. Record: tick tasks in plan.md, run `connore log decision`, and note any
   deviation from the plan.
7. Hand off: before a session ends, update "Current state" and "Next step".
Rules: prefer library defaults over improvising. Don't add dependencies or
services that aren't in the plan without asking. Stop and ask before any
irreversible step (deleting data, paid services, production deploys).
