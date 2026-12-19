---
title: Page blueprints
type: doc
tags: [catalog, blueprints]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to study a full page, then extract its sections.
---

# Page blueprints

## Use when
You are shaping a landing page, pricing page, or dashboard shell.

## Default
Write one note per page in `.ctx/mine/catalog/blueprints/<page>.md` listing its sections in order.

## Use instead when
You need a whole app, not one page. Use the golden project note instead.

## Never
Never download a Tailwind Plus file or a Cruip paid template into the repo.

## Why
A page note tells the agent the section order. The template file is someone else's product.

## Steps
1. Open a Vercel template, a public Cruip page, Radix Themes, or 21st.dev.
2. List the sections from top to bottom.
3. Point each section at a component note or a screenshot twin if you have one.
4. Record the template URL and its license.

## Done when
The note lists every section and the URL it came from.

## Example
`pricing.md` lists hero, plans, comparison, FAQ, and the template URL.

## Common mistakes
Saving the whole template repo under `.ctx/`. Mixing three pricing layouts in one note.

## Sources
Vercel Templates, Cruip, Tailwind Plus, Radix Themes, 21st.dev. Linked only on 2026-12-04. Paid files stay linked.

License: MIT
