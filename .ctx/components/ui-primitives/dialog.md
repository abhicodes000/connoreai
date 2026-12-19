---
title: Dialog
type: component
tags: [ui-primitive, dialog]
updated: 2026-11-19
description: Modal dialog with overlay, content, and an optional close button.
---


# Dialog

Modal dialog with overlay, content, and an optional close button. File: `dialog.tsx`.

## Props

Wraps Radix Dialog. DialogContent showCloseButton defaults to true. DialogFooter showCloseButton defaults to false. Content is max-w-sm, rounded-xl, p-4, duration-100, zoom 95.

## When

A short confirm or a form that must block the page. Do not use it for the marketing hero.

## Example

```tsx
<Dialog><DialogTrigger asChild><Button>New</Button></DialogTrigger><DialogContent><DialogTitle>New project</DialogTitle></DialogContent></Dialog>
```
