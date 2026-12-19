---
title: learn command
type: protocol
tags: [prompt, learn]
source: library
updated: 2026-12-07
description: Run connore learn when the same failure has shown up again.
---

# learn command

Run connore learn when the same failure has shown up again.

Run `connore learn` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
