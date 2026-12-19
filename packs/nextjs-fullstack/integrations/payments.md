---
title: Payments
type: doc
tags: [payments, billing]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before taking money or granting paid access.
---

# Payments

## Use when
A checkout, a subscription, or a refund.

## Default
The provider hosts the card form. Your server creates the session and grants access only from a verified webhook. The database holds the status.

## Use instead when
A free product. Do not add a payment dependency.

## Never
Never handle the card number on your server. Never grant access because the browser said the payment worked. Never invent a price the user did not set.

## Why
The browser return can be forged. The webhook is the record.

## Steps
1. Confirm the plans and amounts with the user.
2. Create the checkout session on the server.
3. On the webhook, verify the signature and the event id.
4. Write the subscription status. Read that status for access.

## Done when
A forged success redirect does not unlock the product. A replayed event does not grant twice.

## Example
The user closes the tab on the success page. Access still turns on when the webhook lands.

## Common mistakes
Unlocking inside the success page. Storing the card token in your users table.

## Sources
Connore pack. Vendor choice stays with the user.

License: MIT
