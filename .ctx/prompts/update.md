---
title: update command
type: protocol
tags: [prompt, update]
source: library
updated: 2026-12-07
description: Run connore update when library entries are stale and mine must stay untouched.
---

# update command

Run connore update when library entries are stale and mine must stay untouched.

Run `connore update` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
