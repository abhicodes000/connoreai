---
title: Layout patterns
type: doc
tags: [layout, page]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when composing a page, a shell, or a section stack.
---

# Layout patterns

## Use when
A page needs regions: header, main, a list, a detail, a footer.

## Default
One shell for signed-in pages and one column for marketing. Sections stack in the order the task needs. Skip a section rather than inventing one.

## Use instead when
A single form. It does not need a marketing section stack.

## Never
Never put a marketing hero inside an app shell. Never fix a width that forces a horizontal scrollbar at 320px.

## Why
Agents mix the landing page and the product into one layout, then both read as unfinished.

## Steps
1. Pick shell or marketing before drawing.
2. Put navigation in the shell, not copied into each page.
3. Let a list use a wrapping grid before adding breakpoints.
4. Keep the reading line short enough to read.

## Done when
The signed-in page and the public page do not share a hero.

## Example
Settings uses the app shell with a title and a form. The pricing page is a public column.

## Common mistakes
A breakpoint per component. A max width that clips the form on a phone.

## Sources
Connore pack.

License: MIT
