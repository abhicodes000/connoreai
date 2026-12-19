---
title: Agent context files
type: guide
tags: [architecture, agents, context, conventions]
updated: 2026-12-06
description: Load when deciding where project instructions for an agent should live.
---


# Agent context files

Put an `AGENTS.md` at the repo root, and one in any subfolder that needs extra context. Many agents read this filename on their own.

Each file answers two things: where the agent is, and where it can go next.

## Shape

- Root: stack, conventions, what to never touch, and pointers to the folders that have their own file.
- Module, such as `backend/auth`: the rules that apply inside that module only.
- Keep each file short. It is read on every task, so every line costs context.

## Reading order for an agent

1. Root `AGENTS.md` for project-level context.
2. Locate the files or folder for the task.
3. The module `AGENTS.md`, if one exists.
4. The parent folder's `AGENTS.md`, for the layer above the module.

## Rules

- Record decisions and their reasons as they are made, and never delete earlier entries. The next session starts from them.
- State the stack, the component source and the icon set explicitly, so the agent does not guess.
- Say which existing components must be reused before new ones are written.
- Scope each rule to where it applies. A root file full of module details stops being read.

## Common mistakes

- One enormous root file that repeats every module's rules.
- Instructions that conflict with the code, which teach the agent to ignore the file.

## Source

The owner's own project note and project-context template from the raw frontend set.
