---
title: Design tokens
type: design-token
tags: [color, type, spacing, radius, shadow, motion]
updated: 2026-11-19
description: Context101 code tokens plus colors measured from the reference layouts. Conflicts are listed, not merged.
---


# Tokens

Two sources. Keep them separate.

## Code palette

From `globals.css`. Hex values are converted from the oklch (chroma 0, so they are neutral).

| Token | Light | Dark |
| --- | --- | --- |
| background | `#ffffff` | `#0a0a0a` |
| foreground | `#0a0a0a` | `#fafafa` |
| card, popover | `#ffffff` | `#171717` |
| primary | `#171717` | `#e5e5e5` |
| secondary, muted | `#f5f5f5` | `#262626` |
| muted-foreground | `#737373` | `#a1a1a1` |
| border, input | `#e5e5e5` | white at 10% / 15% |
| destructive | `#e7000b` | `#ff6467` |

Mint accent, both themes: `#9ff2c4`. `--mint-dim` mixes that at 12%. `themeColor` is `#000000`.

## Reference palette

Pixel samples from `design/references/`, content area, buckets of 8:

- Landing page field, both sets: `#080808`, then `#101010`.
- Solid-accent button, saturated-pixel median on the pricing frame: `#06e27a`. Feature frame: `#06e37b`.
- Hero median `#08c56e` is the accent curtain, not a clean button sample.
- Dashboard sidebar `#04100c`. Dashboard main `#0c1010`.
- Ruled-set body text `#707070`. Headline hex: TODO.

## Conflict

Code mint `#9ff2c4` and the reference accent `#06e27a` are different greens. The dashboard reference is a darker green-black. Use one accent per screen.

## Type, space, radius

Code fonts: Geist sans, Geist Mono. Reference font names: TODO. Code control sizes: button `h-8` / `text-sm`, `xs` `h-6`, `sm` `h-7`, `lg` `h-9`. Badge `h-5` / `text-xs`. Input `h-8`. No full type scale is declared. Reference px: TODO.

No custom spacing scale. Tailwind steps only. Reference gaps: TODO.

`--radius: 0.625rem` (10px). sm 6, md 8, lg 10, xl 14, 2xl 18, 3xl 22, 4xl 26. Checkbox radius `4px`. Reference radii: TODO.

## Shadow and motion

Hover shadows are white at low alpha, not gray. Button: `0 10px 30px -10px rgba(255,255,255,0.35)`. Card lift: `0 24px 60px -30px rgba(255,255,255,0.18)`. Easing and durations: `design/animations/motion.md`.
