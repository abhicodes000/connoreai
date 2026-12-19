---
title: Tables
type: doc
tags: [tables, lists]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before rendering a list of records.
---

# Tables

## Use when
The user scans many rows of their own data.

## Default
One row per record, a header that names the columns, and an empty state when there are no rows. Paginate or filter when the list can grow.

## Use instead when
Three items. A stack of cards is enough.

## Never
Never render an unbounded query into the page. Never make the row clickable with no keyboard path.

## Why
A table of every row in the database will time out and hide the empty case.

## Steps
1. Select the columns the user named.
2. Filter by the tenant.
3. Limit the page size.
4. Give the empty result a sentence and one action.

## Done when
Zero rows shows the empty state, and a keyboard can open a row.

## Example
Invoices show date, status, and total, twenty at a time.

## Common mistakes
A table with no headers. Loading ten thousand rows on first paint.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
