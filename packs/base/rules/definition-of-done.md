---
title: Definition of done
type: rule
tags: [done, review]
stack: any
status: reviewed
verified: 2026-11-22
description: Load before calling a change finished.
---

# Definition of done

## Use when
You are about to commit, open a review, or tell the user the task is finished.

## Default
Done means the check suite passes, the diff matches the spec, and a decision log exists if you chose between two designs.

## Use instead when
The task was a read-only question. Say what you found and skip the suite.

## Never
Never call a change done because the page looks right and the checks were not run.

## Why
A green suite is shared evidence. A screenshot is one person's screen.

## Steps
1. Match each spec sentence to a line in the diff or a test name.
2. Run the project check suite. Fix the first failure before starting a new change.
3. Read the diff for secrets, debug prints, and files outside the task.
4. If you chose one approach over another, run `connore log decision` with the reason.
5. Write the review note as what changed and how it was checked.

## Done when
The suite exits 0, every spec sentence is covered, and no secret is in the diff.

## Example
A form task is done when the empty, error, and success states are tested and `npm test` exits 0.

## Common mistakes
Marking done after the happy path. Leaving a failing check in a file you did not mean to touch.

## Sources
connore base rules. No vendor text.

License: MIT
