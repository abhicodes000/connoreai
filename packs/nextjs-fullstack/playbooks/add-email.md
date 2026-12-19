---
title: Add email
type: playbook
tags: [email]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when a product event should send one mail.
---

# Add email

## Use when
The user named an event that needs mail.

## Default
One template, one send after the write commits, sent from the server.

## Use instead when
The event is already mailed. Add a line to that template instead of a new provider.

## Never
Never send from the browser. Never include a password.

## Why
Mail is the path that leaks secrets and double-sends.

## Steps
1. Name the event and the recipient.
2. Add the template with the fields you will pass.
3. Send from a job or the handler after the commit.
4. Record a failure without claiming the mail arrived.

## Done when
The event sends one mail, and a failed provider does not show a success state.

## Example
A receipt mail goes out after the subscription row is active, not when the browser hits the success url.

## Common mistakes
Two providers sending the same event. A template that dumps the whole user row.

## Sources
Connore pack.

License: MIT
