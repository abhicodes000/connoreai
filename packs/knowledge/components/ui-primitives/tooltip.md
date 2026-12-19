---
title: Tooltip
type: component
tags: [ui-primitive, tooltip]
updated: 2026-11-19
description: Short hover label.
---


# Tooltip

Short hover label. File: `tooltip.tsx`.

## Props

Provider delayDuration defaults to 0. Content, Trigger, and Root forward Radix props.

## When

Icon-only buttons. Do not put required instructions only in a tooltip.

## Example

```tsx
<TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="icon" /></TooltipTrigger><TooltipContent>Sync</TooltipContent></Tooltip></TooltipProvider>
```
