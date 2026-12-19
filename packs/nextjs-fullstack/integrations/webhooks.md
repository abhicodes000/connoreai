---
title: Webhooks
type: doc
tags: [webhooks]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before a route that receives events from another service.
---

# Webhooks

## Use when
Another system will POST events to you.

## Default
Verify the signature against the raw body. Store the event id. Return 2xx only after the work is safe to retry.

## Use instead when
You are calling them. That is a normal request, not a webhook receiver.

## Never
Never parse and trust the JSON before the signature check. Never return 200 and then fail the write with no retry path.

## Why
Anyone can POST to a public url. The signature is the only proof.

## Steps
1. Read the raw body for the signature check.
2. Reject a bad signature with 400 and write nothing.
3. If the event id exists, return 200.
4. Apply the change, then store the id.

## Done when
A bad signature changes no row. A duplicate event changes no row.

## Example
Two deliveries of the same event id leave one subscription row.

## Common mistakes
Using the parsed object to rebuild the body for the signature. Doing a slow job before responding, so the sender retries.

## Sources
Connore pack.

License: MIT
