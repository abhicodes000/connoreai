---
title: Corner button
type: component
tags: [custom, button, outline]
updated: 2026-11-19
description: Outline link with four 10px corner brackets.
---


# Corner button

Outline link with four 10px corner brackets. File: `corner-frame.tsx`.

## Props

CornerButton props: href (string), children, className, glow (default false), variant outline or ghost. Height h-11, px-5, text-sm. glow adds .corner-btn-glow (mint ring). Uses next/link.

## When

The paired outline buttons in the ruled set, primary and secondary. Not the filled accent button of the solid-accent set.

## Example

```tsx
<CornerButton href="/signup" glow>Start free</CornerButton>
```
