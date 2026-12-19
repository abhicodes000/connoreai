---
title: Starter collection plan
type: doc
tags: [catalog, plan]
stack: any
status: reviewed
verified: 2026-12-04
description: The first capture targets. Counts live in mine, not in this file.
---

# Starter collection plan

## Use when
You are deciding what to capture next.

## Default
Run `connore catalog`. Add the next missing note under `.ctx/mine/catalog/<group>/`.

## Use instead when
The task is a single screen. Capture that screen only. Do not fill every group first.

## Never
Never treat the targets as a requirement to download 17 folders of upstream code.

## Why
A small set of notes the agent can retrieve beats a large unread dump.

## Steps
1. Start with shadcn/ui, Mobbin links, React Bits, Bulletproof React, and the Next.js SaaS starter.
2. For each one, store your note, not their repo.
3. On a UI task, load the screenshot twin, the token file, the component note, and the project rule together.
4. Stop when the current task has those four. Raise the counts later.

## Done when
`connore catalog` shows a count for the group you just wrote.

## Example
A button task loads `tokens`, `components/button.md`, and the design rules. It does not load the schema notes.

## Common mistakes
Cloning all five starters before any note exists. Counting a PNG with no markdown twin.

## Sources
This plan. Upstream names are linked from the other catalog entries. Not vendored on 2026-12-04.

License: MIT
