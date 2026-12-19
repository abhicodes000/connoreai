---
title: index command
type: protocol
tags: [prompt, index]
source: library
updated: 2026-12-07
description: Run connore index after entries change and the table looks out of date.
---

# index command

Run connore index after entries change and the table looks out of date.

Run `connore index` at that moment. Do not run it on every message. Read the matching rows from INDEX.md first when the command is search, routes, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
