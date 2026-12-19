---
title: Hero split with media
type: screenshot
tags: [hero, landing, outline, ruled, dark]
updated: 2026-12-06
description: Split hero: copy and outline buttons on the left, a halftone image on the right.
---


# Hero split with media

Frame is 1920×1080 and includes browser chrome and the taskbar. Those are not part of the UI. Exact padding in px is TODO unless a number below was measured from pixels. File `hero-split-media.png`.

## Purpose
Analytics landing hero. The ask is quiet: two outline buttons rather than one filled accent button.

## Layout
Header: wordmark left, five text links, an outline CTA with corner brackets. Hero is two columns split by a vertical rule. Left: three tiny compliance pills, a one-line headline, a gray paragraph, then two bracketed buttons. Right: a full-bleed halftone landscape with a glowing geometric mark. Column ratio looks near 50/50. Exact padding: TODO.

## Color
Dominant bucket: `#080808`, then `#101010`. Muted paragraph median, sampled from the subcopy region: `#707070`. Headline sample did not isolate a clean white (antialiasing). Treat headline as near white. Exact hex: TODO. The image glow is green-cyan. Exact glow hex: TODO. It is not a flat button color.

## Type, radius, shadow, motion
Headline is large and bold, left aligned. Buttons are small. Exact px: TODO. Buttons use square corner brackets (about 10px arms in the Context101 `CornerButton`, which is a different component). This frame's bracket size: TODO. No drop shadow. Motion: TODO.

## Components
Wordmark, text nav, corner-bracket buttons, meta pills, split media panel.
