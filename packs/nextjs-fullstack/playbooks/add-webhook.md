---
title: Add a webhook
type: playbook
tags: [webhooks]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when another service will POST events to this app.
---

# Add a webhook

## Use when
A provider must notify you of a payment, a message, or a change.

## Default
One route, a signature check on the raw body, and an event-id dedupe.

## Use instead when
You only need to call them. Use a normal server request.

## Never
Never skip the signature check in development and leave it skipped. Never apply the side effect before storing the event id.

## Why
The url is public. Retries are normal.

## Steps
1. Add the route and read the raw body.
2. Verify the signature. Reject otherwise.
3. Return success if the event id is already stored.
4. Apply the change and store the id in one transaction.

## Done when
A replay does not double-apply. A bad signature writes nothing.

## Example
invoice.paid twice creates one subscription status change.

## Common mistakes
Trusting a query parameter as the signature. Doing the work and then crashing before the id is stored.

## Sources
Connore pack.

License: MIT
