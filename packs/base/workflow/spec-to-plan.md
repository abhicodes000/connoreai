---
title: Spec to plan
type: workflow
tags: [plan]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when a spec exists and the work is more than one step.
---

# Spec to plan

## Use when
You are about to build from a written spec.

## Default
Turn the spec into a connore plan from the matching blueprint. Do the open phase only.

## Use instead when
The spec is one check. Just do that check.

## Never
Never skip a red gate. Never plan a phase the spec marked out of scope.

## Why
The plan is what stops the agent from jumping to the last screen.

## Steps
1. Match the blueprint.
2. Run connore plan init if no plan exists.
3. Do the next open task.
4. Mark it done only when its check passes.

## Done when
The plan's next step matches the spec, and later phases are still closed.

## Example
Auth is open. Billing stays closed until that gate is met.

## Common mistakes
A plan that lists every idea. Marking a task done because the file exists.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
