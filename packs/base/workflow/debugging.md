---
title: Debugging
type: workflow
tags: [debug]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when something fails and the cause is not already known.
---

# Debugging

## Use when
A test is red, a request 500s, or the user pastes a traceback.

## Default
Reproduce first. Change one thing. Confirm the failure changes with it. Then fix.

## Use instead when
The cause is already named in the error and the line is obvious. Fix that line and add a test.

## Never
Never rewrite the area because it looks messy while you are hunting a bug. Never claim it is fixed without re-running the failure.

## Why
A wide rewrite hides whether the bug is gone.

## Steps
1. Get the exact command or click that fails.
2. Read the first frame that is in this repo.
3. Form one hypothesis and test it with the smallest probe.
4. Fix, then re-run the original failure.
5. Add a regression check if the bug can return quietly.

## Done when
The original command passes, and you can say what was wrong in one sentence.

## Example
The invoice 404s because the query filters the wrong organization column. The test now uses two orgs.

## Common mistakes
Changing five files before reproducing. Printing a secret to see the request.

## Sources
Connore pack.

License: MIT
