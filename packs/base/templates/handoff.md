---
title: Handoff note
type: template
tags: [handoff, template]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when writing a resume note by hand.
---

# Handoff note

## Use when
You need the shape of a handoff and will not run the command.

## Default
Four lines: next step, files, red tests, decision. Prefer connore handoff when the CLI is available.

## Use instead when
The CLI is in the project. Run connore handoff instead of copying this file.

## Never
Never leave a blank section. Never include a secret or a customer record.

## Why
An empty template gets filled with continue, which the next session cannot use.

## Steps
1. Write the next step as a command or a file to open.
2. List the paths you changed.
3. Name the test that is still failing, or say the suite is green.
4. Add one decision sentence if you chose between two designs.

## Done when
Someone else can start from the note without the chat.

## Example
Next: open features/billing/refund.js and add the owner check. Suite: refunds-auth failing.

## Common mistakes
Copying the whole chat into the note. A next step of keep going.

## Sources
Connore pack.

License: MIT
