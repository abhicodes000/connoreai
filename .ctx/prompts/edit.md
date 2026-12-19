---
title: edit command
type: protocol
tags: [prompt, edit]
source: library
updated: 2026-12-07
description: Run connore edit when a user-owned entry in mine needs a change.
---

# edit command

Run connore edit when a user-owned entry in mine needs a change.

Run `connore edit` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
