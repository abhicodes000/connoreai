---
title: doctor command
type: protocol
tags: [prompt, doctor]
source: library
updated: 2026-12-07
description: Run connore doctor when setup fails or before trusting a fresh clone.
---

# doctor command

Run connore doctor when setup fails or before trusting a fresh clone.

Run `connore doctor` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
