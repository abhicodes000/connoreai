---
title: undo command
type: protocol
tags: [prompt, undo]
source: library
updated: 2026-12-07
description: Run connore undo when the last connore command wrote the wrong files.
---

# undo command

Run connore undo when the last connore command wrote the wrong files.

Run `connore undo` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
