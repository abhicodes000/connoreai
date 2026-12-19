---
title: plan command
type: protocol
tags: [prompt, plan]
source: library
updated: 2026-12-07
description: Run connore plan before writing code on a multi-step build.
---

# plan command

Run connore plan before writing code on a multi-step build.

Run `connore plan` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
