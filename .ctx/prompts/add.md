---
title: add command
type: protocol
tags: [prompt, add]
source: library
updated: 2026-12-07
description: Run connore add when the user drops a reference file that should enter mine.
---

# add command

Run connore add when the user drops a reference file that should enter mine.

Run `connore add` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
