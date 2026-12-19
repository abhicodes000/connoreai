---
title: Analytics
type: doc
tags: [analytics]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding a tracker or an event.
---

# Analytics

## Use when
The user asked to measure a product action.

## Default
Track the few events the user named. Send them from one helper. Do not send personal content, secrets, or form values.

## Use instead when
Nobody asked for measurement. Do not add a vendor.

## Never
Never log the request body into analytics. Never add a second tracker for the same event.

## Why
Agents paste a snippet on every page and the product starts collecting things the user did not ask to collect.

## Steps
1. List the events with the user. Stop at that list.
2. Call one function with the event name and the ids, not the text.
3. Load the script only where the user agreed.
4. Document how to turn it off.

## Done when
The named events fire once, and no form value is in the payload.

## Example
project_created carries the project id. It does not carry the project name if that name is customer data.

## Common mistakes
A tracker in the root layout before the user asked. Sending the search query.

## Sources
Connore pack.

License: MIT
