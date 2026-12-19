---
title: memory command
type: protocol
tags: [prompt, memory]
source: library
updated: 2026-12-07
description: Run connore memory when a note belongs to the project memory, not the journal.
---

# memory command

Run connore memory when a note belongs to the project memory, not the journal.

Run `connore memory` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
