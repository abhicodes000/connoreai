---
title: hook command
type: protocol
tags: [prompt, hook]
source: library
updated: 2026-12-07
description: Run connore hook only from the session start hook, not by hand mid-task.
---

# hook command

Run connore hook only from the session start hook, not by hand mid-task.

Run `connore hook` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
