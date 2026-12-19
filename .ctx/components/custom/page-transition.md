---
title: Page transition
type: component
tags: [custom, motion]
updated: 2026-11-19
description: View Transition on route change.
---


# Page transition

View Transition on route change. File: `page-transition.tsx`.

## Props

children: React.ReactNode. enter class page-enter (520ms, 120ms delay). exit class page-exit (220ms).

## When

Wrap a route template. Do not also animate the same nodes with hero-rise.

## Example

```tsx
<PageTransition>{children}</PageTransition>
```
