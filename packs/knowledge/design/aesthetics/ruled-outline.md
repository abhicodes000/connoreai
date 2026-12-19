---
title: Ruled outline profile
type: design-token
tags: [aesthetic, dark, outline, ruled, marketing]
updated: 2026-12-06
description: Load only after match.md selects a dark page with outline buttons and hairline rules.
---


# Ruled outline profile

Dark and quiet. Hairline rules do the dividing. Buttons are outlines, not filled.

## Measured colour

- Page field: `#080808`, then `#101010`.
- Body text: `#707070`, sampled on the split hero. Headline near white. Exact headline hex: TODO.
- The accent shows up as a small square marker and as a glow inside images. It is not a flat button colour. Exact accent hex: TODO, too few pixels for a stable sample.
- No filled accent control. Do not import `#06e27a` from the solid-accent profile to fill that gap.

## Aesthetic

- Two corner-bracket buttons, a primary and a quieter secondary. No solid button on the hero.
- Sections are marked with a small accent square and a short label, not a bracketed word.
- Layout is ruled cells and vertical lines, not floating cards.
- Type is large and left aligned. Numbers in step grids are small and mono-like.

## Structure to load

`hero-split-media.md`, `logo-row-ruled.md`, `steps-ruled-grid.md`, `cta-split-media.md`, `footer-four-column.md`, all under `design/references/`.

Section order: hero, logos, what it does, how it works, closing CTA, footer. See `frontend/patterns/dark-marketing.md`.

## Do not

Do not add a filled green button to make the page "pop". That is the other profile. Do not drop the hairline grid and replace it with shadowed cards.

## Source

Pixel samples already recorded in `design/tokens.md` and the ruled reference specs. No new measurement.
