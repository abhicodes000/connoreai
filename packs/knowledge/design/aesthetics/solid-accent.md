---
title: Solid accent profile
type: design-token
tags: [aesthetic, dark, accent, marketing, landing]
updated: 2026-12-06
description: Load only after match.md selects a dark marketing page with one filled accent button.
---


# Solid accent profile

Dark marketing. One saturated accent, one filled button, a product mock under the headline.

## Measured colour

From `design/tokens.md`. Do not invent the missing ones.

- Page field: `#080808`, then `#101010`.
- Filled button: `#06e27a` on the pricing frame, `#06e37b` on the feature frame. Use one of these and say which.
- `#08c56e` is the hero curtain, not a button sample. Do not use it as the accent.
- Headline near white. Body gray. Exact body hex was not sampled on these frames: TODO.
- Card surfaces sit a hair above the page, with a faint border. Exact card hex: TODO.

## Aesthetic

- One filled accent button for the primary action. Everything else is a text link.
- Section labels are a small accent word in brackets, such as `[ PRICING ]`.
- Headlines are large, bold, often two lines with the second line gray.
- Sticky header: wordmark, text links, one filled action.

## Structure to load

`hero-accent-curtain.md`, `logo-cloud-grid.md`, `feature-split-checklist.md`, `benefit-card-grid.md`, `pricing-three-card.md`, `faq-split-accordion.md`, `cta-centered.md`, `footer-two-column.md`, all under `design/references/`. Section order is in `frontend/patterns/dark-marketing.md`.

Skip a section rather than inventing one. Radius, shadow and type family on these frames are TODO, so take those from `design/project-style.md` once the owner sets them.

## Do not

Do not put this palette on a light canvas. Do not reuse it for the app shell; that profile's button is white, not this accent.

## Source

Pixel samples already recorded in `design/tokens.md`. No new measurement.
