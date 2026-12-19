---
title: install command
type: protocol
tags: [prompt, install]
source: library
updated: 2026-12-07
description: Run connore install when the project has no .ctx folder. It writes the folder system, the knowledge graph, the skill notes, and these command prompts.
---

# install command

Run connore install when the project has no .ctx folder. It writes the folder system, the knowledge graph, the skill notes, and these command prompts.

Run `connore install` at that moment. Do not run it on every message. A person can run the same command. Read the matching rows from INDEX.md first when the command is search, routes, graph, or plan.

## Do not
Do not point this command at .ctx/vault or at .ctx/library. Library changes come from connore update. User edits go to mine.
