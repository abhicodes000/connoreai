---
title: Progress
type: component
tags: [ui-primitive, progress]
updated: 2026-11-19
description: Horizontal meter.
---


# Progress

Horizontal meter. File: `progress.tsx`.

## Props

value is a number. The indicator translates by 100 - value percent. Track is h-1, rounded-full, bg-muted. Fill is bg-primary.

## When

A sync or index meter. The screenshots do not show a progress bar.

## Example

```tsx
<Progress value={40} />
```
