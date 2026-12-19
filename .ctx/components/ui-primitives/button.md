---
title: Button
type: component
tags: [ui-primitive, button]
updated: 2026-11-19
description: Primary and secondary actions.
---


# Button

Primary and secondary actions. File: `button.tsx`.

## Props

variant: default, outline, secondary, ghost, destructive, link. size: default (h-8), xs (h-6), sm (h-7), lg (h-9), icon, icon-xs, icon-sm, icon-lg. asChild uses Slot.Root. Other props pass through to button.

## When

The one filled action in a cluster. outline or ghost for the second action. destructive for delete.

## Example

```tsx
<Button>Save</Button>
<Button variant="outline" size="sm">Cancel</Button>
```
