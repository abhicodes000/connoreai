---
title: Build loop
type: workflow
tags: [workflow, build]
stack: any
status: reviewed
verified: 2026-11-22
description: Load before writing code from a spec.
---

# Build loop

## Use when
A spec exists and the next step is a change in the repo.

## Default
One failing check, then the smallest edit that makes that check pass.

## Use instead when
The spec is still one vague sentence. Write the spec before this loop.

## Never
Never start a second feature while the current check is failing.

## Why
A red check names the gap. A green check is the proof the gap closed.

## Steps
1. Restate the spec in one sentence and name the files you expect to touch.
2. Add or pick one check that fails for the missing behavior.
3. Change only the files that check needs.
4. Re-run that check. On failure, read the first error and change one thing.
5. When it passes, run the full check suite once.
6. Record the choice with `connore log decision`.

## Done when
The new check passes, the full suite passes, and the spec sentence is true in the diff.

## Example
Spec: "POST /orders returns 400 when quantity is 0." The test asserts 400. The handler rejects 0. The test passes.

## Common mistakes
Rewriting the suite to match a broken handler. Editing three modules before the first check runs.

## Sources
connore base workflow. No vendor text.

License: MIT
