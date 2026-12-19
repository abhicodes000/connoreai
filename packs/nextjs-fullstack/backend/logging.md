---
title: Logging
type: doc
tags: [logs]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding a log line.
---

# Logging

## Use when
A failure or a write should be traceable.

## Default
Log the route, the status, a request id, and the ids of the rows you touched.

## Use instead when
A success path that already returns the resource. Do not log the body to be sure.

## Never
Never log secrets, cookies, or the raw body.

## Why
Logs become a second copy of private data.

## Steps
1. Add a request id at the boundary.
2. Log handled errors with the id.
3. Keep the line free of credentials.
4. Use the same shape in the worker.

## Done when
A failed write can be found by the request id, and the line has no secret.

## Example
500 on refund logs the order id and the code.

## Common mistakes
console.log of the session cookie. A log of the full prompt.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
