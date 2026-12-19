---
title: Design token sources
type: doc
tags: [catalog, design, tokens]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to read token structure, then fill the project token file.
---

# Design token sources

## Use when
You are filling color, type, spacing, radius, or shadow for this repo.

## Default
Write the values in the project token file. Record the source URL in that file. Do not paste a whole theme.

## Use instead when
You only need a palette idea. Save one palette note in `.ctx/mine/catalog/tokens/`.

## Never
Never invent a hex. Never copy a paid theme file into the pack.

## Why
Agents reuse the token file. A second unofficial palette makes the screen drift.

## Steps
1. Read the Design Tokens Community Group format before inventing keys.
2. Take spacing and type scale ideas from Tailwind docs, not the whole default theme.
3. Take CSS variable names from the shadcn theme docs or Radix Themes docs.
4. Record the font family from Google Fonts, plus the size you actually use.
5. Replace each blank value in the project token file with one measured value.

## Done when
The token file has a measured value for every color this screen uses.

## Example
`accent: #e9762b` in the token file, with the source URL on the following line.

## Common mistakes
Leaving Tailwind's full palette in the repo "for later". Guessing a shadow blur.

## Sources
Design Tokens Community Group, Tailwind CSS, shadcn/ui theme, Radix Themes, Coolors, Google Fonts. Linked only on 2026-12-04.

License: MIT
