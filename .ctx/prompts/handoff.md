---
title: handoff command
type: protocol
tags: [prompt, handoff]
source: library
updated: 2026-12-07
description: Run connore handoff when the session is ending or work is pausing.
---

# handoff command

Run connore handoff when the session is ending or work is pausing.

Run `connore handoff` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
