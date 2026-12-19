---
title: Dropdown menu
type: component
tags: [ui-primitive, menu]
updated: 2026-11-19
description: Action menu with items, checkbox items, radio items, and submenus.
---


# Dropdown menu

Action menu with items, checkbox items, radio items, and submenus. File: `dropdown-menu.tsx`.

## Props

Item variant defaults to default and can be destructive. inset adds left padding. Forwards Radix menu props. Icons are size-4.

## When

Row actions and the user menu. Not a navigation bar.

## Example

```tsx
<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost">Open</Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Rename</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
```
