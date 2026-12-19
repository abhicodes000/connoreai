---
title: Evals
type: doc
tags: [ai, eval]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before changing a prompt that users depend on.
---

# Evals

## Use when
A model call is part of the product and a change could make it worse.

## Default
Keep a small set of inputs with the output you accept. Run it before shipping a prompt change.

## Use instead when
A one-off experiment the user will not keep. Say so and skip the set.

## Never
Never claim the model is correct because one example looked good. Never put private customer text in the set.

## Why
A prompt change with no check ships a quiet regression.

## Steps
1. Write inputs that represent the real job.
2. Record the answer you would accept for each.
3. Run the set when the prompt or the model name changes.
4. Block the change when a case that used to pass now fails.

## Done when
The set runs and the result is written down.

## Example
Five support replies, each with the reply you would send.

## Common mistakes
Judging from one happy prompt. Using a live customer's message as a fixture.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
