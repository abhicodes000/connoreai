---
title: Add a record flow
type: playbook
tags: [crud]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when adding create, read, update, and delete for one table.
---

# Add a record flow

## Use when
One tenant-owned table needs a full flow.

## Default
Server checks the session and the organization on every verb. The screen has loading, empty, and error.

## Use instead when
The table is a log you only append. Skip update and delete until the user asks.

## Never
Never delete by id without the organization filter. Never build the four screens before the read works.

## Why
A create that does not scope the row is how the next user's data appears in the list.

## Steps
1. Add the table with organization_id.
2. Implement the read and prove a second org cannot see the row.
3. Add create, then update, then delete, each with the same filter.
4. Add the empty and error states on the list.

## Done when
One real row can be created and read back, and another org gets 404.

## Example
Projects list is empty until create. Delete removes the row only for the owning org.

## Common mistakes
Four routes that trust the body's organization id. A list with no empty state.

## Sources
Connore pack.

License: MIT
