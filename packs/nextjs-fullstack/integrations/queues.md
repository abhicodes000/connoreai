---
title: Queues
type: doc
tags: [jobs, queue]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before moving work out of the request.
---

# Queues

## Use when
A task is slow or must retry.

## Default
Write the intent row, enqueue its id, and make the worker exit if that id is already done.

## Use instead when
The work finishes inside the request. Do not add a queue for show.

## Never
Never enqueue without an id you can dedupe. Never retry a payment job with no idempotency key.

## Why
Retries are how a queue double-sends.

## Steps
1. Create the row with a status of pending.
2. Enqueue only the id.
3. In the worker, stop when the status is done.
4. Mark done after the side effect commits.

## Done when
Running the worker twice leaves one side effect.

## Example
A welcome mail job stores the send id and skips the second run.

## Common mistakes
Passing the whole payload with a secret in the message. A worker that always sends.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
