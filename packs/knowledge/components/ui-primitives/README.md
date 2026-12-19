---
title: UI primitives
type: component
tags: [ui-primitive, radix-nova, setup]
updated: 2026-12-06
description: How the copied primitive files are meant to be used, and what was not in the source.
---


# UI primitives

Copied from Context101 `src/components/ui`. Style `radix-nova`, base `neutral`, CSS variables, Lucide. These are MIT and may be used commercially; the notice must stay, so keep `LICENSE` in this folder (MIT, Copyright (c) 2023 shadcn).

## Needs

`react`, `radix-ui`, `class-variance-authority`, `cn`, `lucide-react`, `sonner`, `next-themes`, Tailwind 4, and `shadcn/tailwind.css`. `dialog.tsx` imports `./button`.

`table` and `form` are not in the source project, so they are not in this pack. Add them in the app with `npx shadcn@latest add table form` if a screen needs them. Do not invent a local copy here.

The generator keeps its own command name; that is the tool you run, not a label for this folder.

Each `*.md` next to a component lists the props that are actually declared in that file.
