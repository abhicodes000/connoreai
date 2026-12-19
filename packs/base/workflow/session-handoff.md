---
title: Session handoff
type: workflow
tags: [handoff, session]
stack: any
status: reviewed
verified: 2026-12-07
description: Load at the end of a session or when resuming one.
---

# Session handoff

## Use when
Work will stop, or a new session is starting on the same task.

## Default
Write where it stopped, the next step, and any decision made. Read that note before editing on resume.

## Use instead when
The task is finished and shipped. A handoff is then one line that it is done.

## Never
Never leave the next step as continue. Never paste a secret into the note.

## Why
The next session otherwise re-reads the repo and redoes the last hour.

## Steps
1. State the next concrete step.
2. Name files touched and tests still red.
3. Record a decision with connore log when one was made.
4. Run connore handoff with one sentence.

## Done when
A fresh session can take the next step without asking what happened.

## Example
Next: the refund handler still skips the role check. Test refunds-auth is red.

## Common mistakes
A note that says looked at billing. Resuming by refactoring instead of reading the note.

## Sources
Connore pack. The command is connore handoff.

License: MIT
