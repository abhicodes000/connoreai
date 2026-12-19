---
title: Database design
type: doc
tags: [database, tenancy]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before a table, a query, or a tenant boundary.
---

# Database design

## Use when
A new table, or a query that reads another user's data.

## Default
Every tenant-owned row carries the organization id. Every query filters on it. Migrations are forward-only files, run from empty in CI.

## Use instead when
A single-user local tool with one operator. Still name the owner column so a second user does not require a rewrite.

## Never
Never take an id from the client and skip the organization filter. Never edit a migration that has already run in production.

## Why
A missing tenant filter is a data leak, and it looks like a normal query.

## Steps
1. Put organization_id on each tenant table and index it with the columns you filter.
2. Resolve the organization from the session, then query.
3. Add a migration file. Do not change the last one after it has shipped.
4. Add the index the new filter needs in the same change.

## Done when
A user in org A cannot read a row from org B by guessing the id.

## Example
GET /invoices/123 for a member of another org returns 404, not the invoice.

## Common mistakes
A shared table with no owner column. A query that filters only by the id in the URL.

## Sources
Connore pack.

License: MIT
