---
title: Recorded app palette
type: design-token
tags: [aesthetic, tokens, neutral, code, theme]
updated: 2026-12-06
description: Load only when the owner asks for the palette already in the codebase.
---


# Recorded app palette

This is one existing app's tokens, from `design/tokens.md`. It is not the default for new work. Load it only when the owner points at the current code.

## Colour

Neutrals, converted from oklch at chroma 0:

| Token | Light | Dark |
| --- | --- | --- |
| background | `#ffffff` | `#0a0a0a` |
| foreground | `#0a0a0a` | `#fafafa` |
| card | `#ffffff` | `#171717` |
| primary | `#171717` | `#e5e5e5` |
| muted | `#f5f5f5` | `#262626` |
| muted text | `#737373` | `#a1a1a1` |
| destructive | `#e7000b` | `#ff6467` |

Mint accent, both themes: `#9ff2c4`, with a 12% dim mix. This is not the reference accent `#06e27a`. Do not swap them.

## Type, radius, motion

UI face is Geist, code is Geist Mono. Radius base is `0.625rem`. Shadows are white at low alpha, not gray clouds. Durations and easings: `design/animations/motion.md`.

## Do not

Do not merge this mint with the marketing green. If the owner wanted that green, `solid-accent.md` is the profile. Record a conflict in `design/tokens.md` rather than averaging the two hexes.

## Source

`design/tokens.md`, code palette section. Values copied from that record, not re-measured.
