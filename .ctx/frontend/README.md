---
title: Frontend layer
type: doc
tags: [index, load-order, frontend, architecture]
updated: 2026-12-06
description: Load first on any frontend task. Mechanics apply immediately; colour waits for the owner.
---


# Frontend layer

Two passes. Do them in this order.

## 1. Function, before any pixels

These improve structure and output on every project. Apply them without asking. They say nothing about colour.

| Task | Load |
| --- | --- |
| Where a file goes | `architecture/project-structure.md`, `architecture/naming.md` |
| A new feature | `architecture/feature-modules.md`, `architecture/import-boundaries.md` |
| A route or layout shell | `architecture/routing.md`, `layout/responsive.md` |
| State, fetch, or a mutation | `state/state-categories.md`, `state/api-layer.md`, `state/server-cache.md` |
| A component | `components/composition.md`, `components/variants.md` |
| A form | `forms/form-architecture.md`, `forms/validation.md` |
| Anything interactive | `accessibility/semantics-and-keyboard.md` |
| Auth, roles, user input | `architecture/security.md` |
| A slow view | `performance/rendering.md` |
| Tests | `testing/strategy.md` |

For a new screen, load the first row plus state, composition and accessibility even when the task does not name them. That is the default layer.

## 2. Colour and aesthetic, after the owner speaks

Do not open `design/references/` or copy a hex out of `design/tokens.md` yet.

1. Ask mode, accent, feel and page type.
2. Write the answers in `design/project-style.md`.
3. Follow `design/aesthetics/match.md` and load the one profile it names.
4. That profile is what supplies the specific colours, button style and which reference specs to open.

If nothing in the dataset matches, say so and build from the owner's values. Do not fall back to the dark green profiles.

## Holds for every palette

Contrast, focus and target size: `accessibility/wcag-targets.md`. One accent per screen, no invented pixel padding: `design/rules.md`.

## Source

This project's own load order. The profiles cite measurements already in `.ctx`.
