---
title: Bug report
type: template
tags: [bug, template]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when writing down a defect.
---

# Bug report

## Use when
A failure needs a record someone else can reproduce.

## Default
Write the command or the click, what you expected, and what happened. Name the file if you know it.

## Use instead when
You are about to fix it in the same minute. Still write one line in the log.

## Never
Never include a secret, a customer record, or a guess stated as a fact.

## Why
A report that cannot be replayed gets closed as unreproducible.

## Steps
1. State the action.
2. State the expected result.
3. State the actual result.
4. Add the smallest input that shows it.

## Done when
Another person can run the same action and see the same failure.

## Example
Click Refund on order 12. Expected status refunded. Saw 500.

## Common mistakes
It is broken, with no step. Pasting a production dump.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
