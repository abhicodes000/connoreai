---
title: Plan template
type: template
tags: [planning, plan]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when you need the shape of a plan and will not run connore plan.
---

# Plan template

## Use when
The CLI is unavailable and a plan still has to be written.

## Default
Each phase has tasks, an acceptance line, and a gate. The next step is one line.

## Use instead when
The CLI is available. Run connore plan init instead of copying this file.

## Never
Never leave the next step as continue. Never open every phase at once.

## Why
A plan with no gate is a list of wishes.

## Steps
1. Name the blueprint.
2. Write the current phase and the next task.
3. Give each phase a check you can run.
4. Keep later phases closed.

## Done when
Someone can tell what to do next and what must be true first.

## Example
Next: add the session check. Gate: a signed-out request returns 401.

## Common mistakes
A flat list of features with no order.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
