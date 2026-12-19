---
title: Error handling
type: rule
tags: [errors]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when a call can fail and the user must be able to continue.
---

# Error handling

## Use when
A request, a job, or a parse can throw.

## Default
Catch at the boundary. Tell the user what to do next. Keep the detail in the log.

## Use instead when
A programmer error during development. Let it crash the test. Do not swallow it.

## Never
Never catch and continue with an empty success. Never show the user a raw exception string.

## Why
A swallowed error looks like the write worked.

## Steps
1. Decide the boundary: the handler, the job runner, or the form.
2. Log a stable message and an id, not the user's secret.
3. Return a status the caller already branches on.
4. Leave the user's input in place.

## Done when
A forced failure is visible, logged, and does not report success.

## Example
A payment call times out. The order stays unpaid. The user sees a retry, not a receipt.

## Common mistakes
An empty catch. A success toast before the response arrives.

## Sources
Connore pack.

License: MIT
