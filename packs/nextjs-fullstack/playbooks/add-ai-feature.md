---
title: Add a model feature
type: playbook
tags: [ai]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when the product is about to call a model.
---

# Add a model feature

## Use when
The user named one job for the model.

## Default
One server call, one cap, and a small eval before the prompt is allowed to change.

## Use instead when
The blueprint is not an AI product. Do not add a model to look modern.

## Never
Never ship the first prompt with no failing case written down. Never hide the cost.

## Why
The feature works once in the demo and drifts after the next edit.

## Steps
1. Write the job in one sentence with the user.
2. Call from the server with a cap.
3. Add the eval cases from the evals note.
4. Show a plain error when the call fails.

## Done when
The eval runs, and a signed-out user cannot trigger the call.

## Example
A support draft the user can edit before it is sent.

## Common mistakes
A chat panel with no cap and no record of what was sent.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
