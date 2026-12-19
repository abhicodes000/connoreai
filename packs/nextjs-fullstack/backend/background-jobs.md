---
title: Jobs and webhooks
type: doc
tags: [jobs, webhooks]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before work that must not run inside the request.
---

# Jobs and webhooks

## Use when
A task is slow, must retry, or is triggered by another service.

## Default
The request writes a row and enqueues the work. The worker is idempotent. A webhook verifies a signature before it reads the body as trusted.

## Use instead when
A read that finishes in the request. Do not add a queue to look scalable.

## Never
Never do the slow call inside the request and hope the platform waits. Never trust a webhook body before the signature check. Never let a retry apply a payment twice.

## Why
The request times out, the retry runs, and the user is billed or emailed twice.

## Steps
1. Write the intent row first, with a status.
2. Enqueue the job with that row id.
3. In the worker, exit if the row is already done.
4. For a webhook, verify the signature, then dedupe on the event id.

## Done when
Running the worker twice leaves one result. A bad signature writes nothing.

## Example
A second delivery of invoice.paid finds the event id and returns 200 without granting access again.

## Common mistakes
Parsing the webhook JSON first. Sending the email in the request handler.

## Sources
Connore pack.

License: MIT
