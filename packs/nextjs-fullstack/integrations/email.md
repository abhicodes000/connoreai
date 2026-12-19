---
title: Email
type: doc
tags: [email]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before sending mail from the product.
---

# Email

## Use when
A sign-up, a receipt, or a password reset.

## Default
Send from the server or a job. Use a template with the few fields you intend. Do not put a secret in the mail body beyond a one-time link.

## Use instead when
Mail the user asked you not to send. Do not add a drip.

## Never
Never send from the client. Never put a password or a session token in the email. Never email every user because a loop forgot a filter.

## Why
A client-sent mail is spoofable, and a bad loop is how a product spams its own customers.

## Steps
1. Name the one event that sends the mail.
2. Render the template with escaped fields.
3. Send after the write commits, from a job if the provider is slow.
4. Log the message id, not the body, when it fails.

## Done when
The mail goes out once for the event, and a failed send does not roll back a payment.

## Example
A reset link expires and does not include the user's password.

## Common mistakes
Sending inside the render. A template that injects raw HTML from the user's name.

## Sources
Connore pack.

License: MIT
