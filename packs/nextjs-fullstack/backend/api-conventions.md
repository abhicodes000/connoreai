---
title: API conventions
type: doc
tags: [api, http]
stack: nextjs
status: reviewed
verified: 2026-11-22
description: Load before adding or changing a route handler.
---

# API conventions

## Use when
You are adding a Route Handler under `app/`.

## Default
`route.js` returns JSON. Validate the body on the server. Use 400, 401, 403, 404, and 500 only.

## Use instead when
The response is a file download. Stream the bytes and set `Content-Type`. Still validate the query on the server.

## Never
Never return a stack trace, SQL text, or a service key in the response body.

## Why
The client can send any JSON. Status codes are the contract the caller branches on.

## Steps
1. Put the handler in `app/<path>/route.js` and export the verb: `GET`, `POST`, `PATCH`, or `DELETE`.
2. Parse the body with `request.json()`. On bad JSON, return 400 `{ "error": "Invalid JSON." }`.
3. Validate every field on the server. Return 400 `{ "error": "<field> <reason>" }`.
4. Return 401 when the session is missing, 403 when the role is wrong, 404 when the row is missing.
5. Return 200 with the resource, or 201 with the created resource and its id.
6. Log the server error. Return 500 `{ "error": "Something went wrong." }`.

## Done when
A missing field returns 400, a missing session returns 401, and the body has no stack.

## Example
`POST /api/orders` with `{ "quantity": 0 }` returns 400 `{ "error": "quantity must be at least 1" }`.

## Common mistakes
Trusting an id from the client to decide ownership. Returning 200 with `{ "ok": false }`.

## Sources
Next.js Route Handlers docs, read 2026-11-22. No vendor code.

License: MIT
