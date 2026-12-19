---
title: Card
type: component
tags: [ui-primitive, card]
updated: 2026-11-19
description: Surface with header, content, and footer slots.
---


# Card

Surface with header, content, and footer slots. File: `card.tsx`.

## Props

Card size: default or sm. Spacing is --spacing(4), or --spacing(3) when size is sm. Radius rounded-xl, ring-1 ring-foreground/10. Header, Title, Description, Action, Content, Footer are divs.

## When

Group a title and supporting text. On the dark marketing shots, prefer a hairline border over a floating shadow.

## Example

```tsx
<Card><CardHeader><CardTitle>Pro</CardTitle><CardDescription>Unlimited missions.</CardDescription></CardHeader><CardContent>...</CardContent></Card>
```
