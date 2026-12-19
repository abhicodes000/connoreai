---
title: init command
type: protocol
tags: [prompt, init]
source: library
updated: 2026-12-07
description: Run connore init only when the project has no .ctx folder.
---

# init command

Run connore init only when the project has no .ctx folder.

Run `connore init` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
