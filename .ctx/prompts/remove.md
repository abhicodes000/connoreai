---
title: remove command
type: protocol
tags: [prompt, remove]
source: library
updated: 2026-12-07
description: Run connore remove when the user wants a mine entry gone. Never remove library.
---

# remove command

Run connore remove when the user wants a mine entry gone. Never remove library.

Run `connore remove` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
