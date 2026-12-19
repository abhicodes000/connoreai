---
title: Component sources
type: doc
tags: [catalog, components]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to study components, then write your own usage note.
---

# Component sources

## Use when
You need a button, form, dialog, or page section and want a known pattern.

## Default
Write a usage note in `.ctx/mine/catalog/components/<name>.md`. Name the registry URL. Describe props in your own words.

## Use instead when
The block is animated. Use `.ctx/mine/catalog/motion/` instead.

## Never
Never paste shadcn, 21st.dev, Aceternity, or Origin UI source into a pack.

## Why
The agent needs when to use the component. The upstream file is the implementation, and its license stays upstream.

## Steps
1. Open the component on shadcn/ui first.
2. Check shadcn.io or 21st.dev only if the core registry has no match.
3. Record the component name, the URL, and the one case you will use it for.
4. Keep attribution if you later vendor a file whose license requires it.

## Done when
The note has a source URL and a Never line for the variant you will not use.

## Example
`dialog.md` says "use for a destructive confirm; source: https://ui.shadcn.com".

## Common mistakes
Vendoring a premium Aceternity block. Skipping the usage note and pasting JSX into chat.

## Sources
shadcn/ui, shadcn.io, 21st.dev, Aceternity UI, Origin UI. Linked only on 2026-12-04. Not vendored.

License: MIT
