---
title: Code review
type: workflow
tags: [review]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when looking at a diff, yours or someone else's.
---

# Code review

## Use when
A change is about to be called finished or merged.

## Default
Read the diff against the spec. Check auth, tenant filters, secrets, and the unhappy states. Comment on the behavior.

## Use instead when
You wrote it and the suite covers the risk. Still read the diff once.

## Never
Never approve what you did not open. Never rewrite the change in the review.

## Why
A review that only says looks good lets the forbidden path through.

## Steps
1. Read the spec or the phase gate.
2. Read the diff.
3. Check the Never lines that apply.
4. Name a file when something is wrong.

## Done when
The notes are either empty because you checked, or they name a file.

## Example
The refund handler is missing the role check. That is the comment.

## Common mistakes
Style nits on an auth bug. Approving a diff you skimmed.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
