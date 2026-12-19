---
title: Motion
type: animation
tags: [motion, easing, duration, css]
updated: 2026-11-19
description: Durations and easings copied from Context101 globals.css.
---


# Motion

Source: `context101/src/app/globals.css`. Screenshot frames are stills, so their motion is TODO.

## Easing

- `--ease-out-expo`: `cubic-bezier(0.16, 1, 0.3, 1)`
- `--ease-soft`: `cubic-bezier(0.22, 1, 0.36, 1)`
- Lenis wheel easing: `1 - (1 - t) ** 4`, duration `1.15s` (`smooth-scroll.tsx`)

## Durations

| Name | Time | Delay | Travel |
| hero-rise | 1.1s | `--d` | 24px up, blur 10px to 0 |
| hero-line | 1.4s | `--d` | 0.45em, rotateX -35deg, blur 12px |
| hero-glow | 2.4s | 0 | scale 0.85 to 1 |
| link underline | 0.5s | 0 | scaleX 0 to 1 |
| button lift | 0.45s | 0 | translateY -2px; active 0.15s to scale 0.98 |
| button sheen | 0.9s | 0 | translateX -120% to 120% |
| card lift | 0.6s | 0 | translateY -4px |
| pop-in | 0.35s | 0 | -6px and scale 0.98 |
| section-in | 0.55s, stagger 0.6s | 0, 60, 120, 180, 240, then 300ms | 12px up |
| page-out | 220ms | 0 | -10px, blur 4px, ease `cubic-bezier(0.4, 0, 1, 1)` |
| page-in | 520ms | 120ms | 14px, blur 6px |
| marquee | 40s | 0 | translateX -50%, linear, infinite |
| text sheen | 7s | 0 | background-position 120% to -120% |
| orb drift | 38s, 46s, 52s | 0 | ease-in-out, alternate |

Dialog open/close uses `duration-100` with fade and zoom 95.

Reduced motion: hero, sheen, orb, button, and card transforms are turned off. View transitions go to `0s`.
