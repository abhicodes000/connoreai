---
title: Add billing
type: playbook
tags: [billing, stripe]
stack: nextjs
status: reviewed
verified: 2026-11-22
description: Load when adding subscriptions or one-time payments.
---

# Add billing

## Use when
The product needs a subscription or a one-time charge.

## Default
Stripe hosted Checkout. Create prices in the Stripe dashboard, not in the client.

## Use instead when
The customer already pays and you are changing the price. Update the subscription on the server.

## Never
Never trust the browser for plan status. Never store a card number.

## Why
Card data stays at Stripe. Webhooks arrive twice and out of order, so access has to follow a row in your database.

## Steps
1. Create the product and price in the Stripe dashboard. Keep the price id.
2. Add a server route that creates a Checkout Session and returns its url.
3. Add a webhook route. Read the raw body, then verify `Stripe-Signature` with the endpoint secret.
4. Insert `event.id` under a unique constraint before you change access. On conflict, return 200 and stop.
5. Also store `data.object.id` and `event.type`. Two event ids can describe one change.
6. Write subscription status in your database. Read access from that row.
7. Handle past_due, canceled, and refunded.
8. Replay events with the Stripe CLI before live mode.

## Done when
A retried webhook does not grant access twice, and a failed payment removes access.

## Example
`checkout.session.completed` sets `subscriptions.status` to `active`. The same `evt_` id changes nothing the second time.

## Common mistakes
Calling `request.json()` before signature verification. Using `event.created` as the idempotency key.

## Sources
Stripe docs, "Receive Stripe events" and "Fulfill orders", read 2026-11-22.

License: MIT
