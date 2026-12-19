---
title: Toaster
type: component
tags: [ui-primitive, toast]
updated: 2026-11-19
description: Toast host wired to next-themes and Sonner.
---


# Toaster

Toast host wired to next-themes and Sonner. File: `sonner.tsx`.

## Props

Exports Toaster. Reads theme from useTheme (default system). Icons are Lucide at size-4. Colors come from --popover and --border. Radius uses --radius.

## When

Mount once in the root layout. Call toast() from sonner for save and error feedback.

## Example

```tsx
<Toaster />
```
