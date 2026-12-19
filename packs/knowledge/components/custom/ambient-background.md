---
title: Ambient background
type: component
tags: [custom, background]
updated: 2026-11-19
description: Fixed grid, three drifting orbs, and a noise layer.
---


# Ambient background

Fixed grid, three drifting orbs, and a noise layer. File: `ambient-background.tsx`.

## Props

No props. aria-hidden, pointer-events none, z-index -10. Motion lives in the CSS classes ambient-grid, ambient-orb, ambient-noise.

## When

Behind a dark marketing page. It is grayscale in the CSS, not the accent curtain in `design/references/hero-accent-curtain.md`.

## Example

```tsx
<AmbientBackground />
```
