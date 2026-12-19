---
title: lint command
type: protocol
tags: [prompt, lint]
source: library
updated: 2026-12-07
description: Run connore lint before calling an entry finished.
---

# lint command

Run connore lint before calling an entry finished.

Run `connore lint` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
