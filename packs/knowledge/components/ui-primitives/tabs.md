---
title: Tabs
type: component
tags: [ui-primitive, tabs]
updated: 2026-11-19
description: Horizontal or vertical tabs.
---


# Tabs

Horizontal or vertical tabs. File: `tabs.tsx`.

## Props

orientation defaults to horizontal. TabsList variant: default or line. line draws a 2px foreground bar under the active tab. Triggers are text-sm.

## When

The feature tabs in `design/references/feature-split-checklist.md` are the line style. Use default when the list needs a muted track.

## Example

```tsx
<Tabs defaultValue="fix"><TabsList variant="line"><TabsTrigger value="fix">Fix a Bug</TabsTrigger></TabsList><TabsContent value="fix">...</TabsContent></Tabs>
```
