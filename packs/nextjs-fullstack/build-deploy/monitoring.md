---
title: Monitoring
type: doc
tags: [logs, errors]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before a production deploy or when asked how failures will be seen.
---

# Monitoring

## Use when
The user needs to know when production breaks.

## Default
Log a request id, the route, and the status. Alert on an error spike, not on a single 404.

## Use instead when
A local project with no users. Say there is nothing to watch yet.

## Never
Never log a password, a token, a card number, or a full request body.

## Why
Without a signal, the first report is a user.

## Steps
1. Name the log line for a handled error and an unhandled one.
2. Keep secrets out of the line.
3. Tell the user where to look after deploy.

## Done when
A forced 500 produces one log line and no secret.

## Example
The refund failure logs the order id and the status, not the card.

## Common mistakes
Logging the whole JSON body. An alert on every 404.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
