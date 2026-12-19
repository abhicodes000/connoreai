---
title: Switch
type: component
tags: [ui-primitive, switch]
updated: 2026-11-19
description: Boolean toggle.
---


# Switch

Boolean toggle. File: `switch.tsx`.

## Props

size: default (32×18.4) or sm (24×14). Checked uses primary. Forwards Radix Switch props.

## When

The monthly / yearly billing toggle in `design/references/pricing-three-card.md`. Label the two states in text next to it.

## Example

```tsx
<Switch checked={yearly} onCheckedChange={setYearly} />
```
