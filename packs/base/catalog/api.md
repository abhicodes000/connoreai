---
title: API example sources
type: doc
tags: [catalog, api]
stack: any
status: reviewed
verified: 2026-12-04
description: What to extract from public APIs without storing credentials.
---

# API example sources

## Use when
You are defining a request, an error body, pagination, or a webhook.

## Default
Write `.ctx/mine/catalog/api/<name>.md` with the method, path, status codes, and one JSON body.

## Use instead when
The installed pack already has API conventions. Load that file and add only the new route.

## Never
Never store a Stripe secret, a Postman environment, or a bearer token in the note.

## Why
Agents copy the last JSON they saw, including sample keys.

## Steps
1. Read the OpenAPI spec or the vendor docs for that route.
2. Record method, path, 2xx body, and the 4xx body you will return.
3. Note pagination as `limit` plus a cursor or an offset, and pick one.
4. For webhooks, record the signature header and the event name, not a live secret.

## Done when
The note has one success body and one error body, and no credential.

## Example
`create-customer.md` shows `POST /v1/customers` returning 201 `{ "id": "cus_example" }`.

## Common mistakes
Pasting a Postman collection export. Returning 200 for a failed card charge.

## Sources
OpenAPI, Postman docs, Stripe API, GitHub REST API, JSONPlaceholder. Linked only on 2026-12-04. No secrets copied.

License: MIT
