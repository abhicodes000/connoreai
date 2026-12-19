---
title: Select
type: component
tags: [ui-primitive, select]
updated: 2026-11-19
description: Dropdown of one choice.
---


# Select

Dropdown of one choice. File: `select.tsx`.

## Props

Root, Group, Value, Trigger, Content, Label, Item, Separator, and scroll buttons. Trigger size: sm or default. Forwards Radix Select props.

## When

A short fixed list (plan, role). Use a menu, not a select, for actions.

## Example

```tsx
<Select><SelectTrigger><SelectValue placeholder="Plan" /></SelectTrigger><SelectContent><SelectItem value="pro">Pro</SelectItem></SelectContent></Select>
```
