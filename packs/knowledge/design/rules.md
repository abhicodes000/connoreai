---
title: Design rules
type: rule
tags: [always, never, contrast, motion, type]
updated: 2026-12-06
description: Visual rules that hold for any palette. They do not choose the palette.
---


# Rules

Colour, type family and aesthetic come from the owner, then from one profile in `design/aesthetics/`. Nothing below picks a hue.

## Always

1. Use one accent per screen. A second hue is a different design, not a highlight.
2. Keep the headline much larger than the body, and keep body copy off pure black and pure white when it sits on a tinted field.
3. Give the primary action one clear treatment. Secondaries stay quieter: text, outline, or brackets.
4. Use hairline borders on dark cards. Skip heavy gray drop shadows.
5. Honor `prefers-reduced-motion`.
6. Meet the contrast, focus and target-size floors in `frontend/accessibility/wcag-targets.md` for whatever colours were chosen.

## Never

1. Never choose a background, accent or font before `design/aesthetics/match.md` has run.
2. Never treat two recorded greens as the same green. Name the profile the value came from.
3. Never set a type family by guessing a reference frame. If it is TODO, ask.
4. Never invent pixel padding. Spacing in the frames is TODO; use the project's spacing scale.
5. Never leave motion running when the user asks for reduced motion, and never swap in bounce easing.
6. Never recolor a dark reference onto a light canvas. If the owner asked for light, that profile does not apply.
7. Never copy third-party effect source into this folder when its licence forbids redistribution. See `components/motion-effects/README.md`.
8. Never default to purple, violet, indigo, or a purple-to-blue gradient. That list, and the other unasked defaults, is `.ctx/skills/deslop.md`. A hue the owner or a profile named still stands.

## Source

Split out of the earlier reference-specific rules so those values live in `design/aesthetics/` instead of applying to every project.
