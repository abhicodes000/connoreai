---
title: Database schema sources
type: doc
tags: [catalog, database]
stack: any
status: reviewed
verified: 2026-12-04
description: Which schema examples to study, and what to write down.
---

# Database schema sources

## Use when
You are adding users, orgs, roles, billing, files, or an audit log.

## Default
Write one schema note in `.ctx/mine/catalog/schemas/<name>.md` with tables, keys, and relations.

## Use instead when
You only need the migration command. Load the pack's migrations note if it exists.

## Never
Never commit a production connection string or a dump from a real database.

## Why
A named schema stops the agent from inventing a second users table.

## Steps
1. Read Prisma docs, a Prisma example, Drizzle docs, or a Supabase schema example.
2. Draw the relation in words: one org has many members.
3. Include the columns you will query: id, foreign key, and the status field.
4. Use DBDiagram only as a sketch. Store the written tables, not only the picture.

## Done when
The note lists tables, primary keys, and foreign keys for that one area.

## Example
`billing.md` lists Customer, Subscription, and Invoice, with `customer_id` on the last two.

## Common mistakes
One file that models the entire SaaS. A screenshot of an ERD with no columns.

## Sources
Prisma, Prisma examples, Drizzle ORM, Supabase database docs, DBDiagram. Linked only on 2026-12-04.

License: MIT
