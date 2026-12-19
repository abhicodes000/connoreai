---
title: routes command
type: protocol
tags: [prompt, routes]
source: library
updated: 2026-12-07
description: Run connore routes after update or add so the task table matches the library.
---

# routes command

Run connore routes after update or add so the task table matches the library.

Run `connore routes` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
