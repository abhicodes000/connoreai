---
title: Validation and errors
type: doc
tags: [validation, errors]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before trusting a request body or showing a failure.
---

# Validation and errors

## Use when
A handler accepts input, or a failure must be shown to the caller.

## Default
Validate type, range, and length on the server. Return one error object the client can show. Log the real cause on the server only.

## Use instead when
A generated file download with no user input. Still check the query id belongs to the caller.

## Never
Never return a stack, a query, or a secret in the response. Never accept a string where a number is required and coerce it quietly.

## Why
The client can send any JSON. The response is also what an attacker reads.

## Steps
1. Parse JSON. Bad JSON is 400.
2. Check each field. Name the field in the error.
3. Map a known failure to 400, 401, 403, or 404.
4. On an unexpected failure, log it and return a generic 500.

## Done when
A bad field names itself, and the response body has no stack.

## Example
quantity 0 returns 400 with the field name. A database timeout returns 500 and a generic sentence.

## Common mistakes
200 with an ok false flag. Returning the driver error to the browser.

## Sources
Connore pack. Pairs with the API conventions entry.

License: MIT
