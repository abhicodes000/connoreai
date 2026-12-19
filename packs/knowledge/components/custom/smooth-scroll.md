---
title: Smooth scroll
type: component
tags: [custom, motion]
updated: 2026-11-19
description: Lenis smooth wheel scrolling locked to the GSAP ticker.
---


# Smooth scroll

Lenis smooth wheel scrolling locked to the GSAP ticker. File: `smooth-scroll.tsx`.

## Props

No props. Duration 1.15s. Easing 1 - (1 - t) ** 4. Anchor offset -72. Bails out when prefers-reduced-motion is set. Depends on lenis and gsap.

## When

Marketing pages only. Leave app shells on native scroll.

## Example

```tsx
<SmoothScroll />
```
