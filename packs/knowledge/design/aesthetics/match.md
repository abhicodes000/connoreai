---
title: Match a visual style
type: workflow
tags: [style, color, aesthetic, intake, theme]
updated: 2026-12-06
description: Load before any visual decision. Ask first, then load only the matching profile.
---


# Match a visual style

Architecture, structure, state, accessibility and performance load without a palette. Colour and aesthetic do not. Ask, then open one profile from this folder. Do not open `design/references/` until a profile names them.

## Ask these, and wait

1. Mode: light, dark, or both.
2. Accent: the hue, or "none, keep it neutral".
3. Feel: bold and filled, quiet and outlined, or a dense signed-in app.
4. Page: marketing landing, or an app shell.

Record the answers in `design/project-style.md` before loading anything else. If a row there is already set, use it and skip the question.

## Then load exactly one

| They said | Load |
| --- | --- |
| Dark, a bright accent, one filled button, a marketing page | `solid-accent.md` |
| Dark, quiet, outline or bracket buttons, ruled sections | `ruled-outline.md` |
| A signed-in app: sidebar, overview, dense UI | `app-shell.md` |
| "Use the palette already in the code" | `code-neutral.md` |

Load the named file and the reference specs it lists. Apply its measured values. Do not mix two profiles on one screen.

## When nothing matches

Say so. A light page, a second hue, or a serif editorial look is not in this dataset, so do not borrow a dark field or a green button to fill the gap. Record the owner's values in `design/project-style.md` and build from those, still obeying contrast in `frontend/accessibility/wcag-targets.md`.

## Never

1. Never pick a profile because it is the only one with numbers.
2. Never average two profiles into a third palette.
3. Never treat a reference frame as the product's brand.
4. Never fill a blank accent with purple, violet, indigo, or a gradient. Open `.ctx/skills/deslop.md` before choosing a color, typeface, or layout the owner did not name.

## Source

Measured values already recorded under `design/tokens.md` and `design/references/`. No new colours were sampled for this file.
