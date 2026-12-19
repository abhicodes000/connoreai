---
title: Input
type: component
tags: [ui-primitive, input]
updated: 2026-11-19
description: Single-line text field.
---


# Input

Single-line text field. File: `input.tsx`.

## Props

Forwards input props, including type. Height h-8, radius rounded-lg, px-2.5, text-sm from the md breakpoint. Invalid state uses the destructive ring.

## When

Names, emails, search. Pair with Label. Use Textarea when the value is more than one line.

## Example

```tsx
<Label htmlFor="email">Email</Label>
<Input id="email" type="email" />
```
