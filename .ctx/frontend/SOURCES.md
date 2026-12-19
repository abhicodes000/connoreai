---
title: Frontend sources and licences
type: doc
tags: [licensing, sources, attribution, frontend]
updated: 2026-12-06
description: Load before adding or editing a frontend entry, to record its source.
---


# Frontend sources and licences

Every entry under `frontend/` and `design/token-structure.md` summarises one of the sources below. All wording in the pack is original; no source text, code or screenshot is reproduced.

Only openly licensed sources are named here. Anything whose licence restricts redistribution or commercial reuse is recorded in `PROVENANCE.md` at the root of `.ctx/`, which is internal and not part of a distributable pack. Those names do not appear in any entry.

| Source | Licence | Used by |
| --- | --- | --- |
| Bulletproof React | MIT, (c) 2024 Alan Alickovic | architecture, state, forms, components, performance |
| shadcn/ui | MIT, (c) 2023 shadcn | `frontend/components/library-choice.md`, `frontend/components/variants.md` |
| Design Tokens Community Group reports | W3C Software and Document License | `design/token-structure.md` |
| WCAG 2.2, W3C Recommendation 12 December 2024 | (c) 2020-2024 W3C, W3C document use rules | all three accessibility entries, `frontend/layout/responsive.md` |
| Zustand reference index | MIT library docs, index page only | `frontend/state/client-store.md` |
| web.dev performance overview | navigation page only | `frontend/performance/images-and-vitals.md` |
| Owner's own notes | owned by this project | `frontend/architecture/agent-context-files.md` |

## Named as subject, not as source

`frontend/rendering/server-and-client.md` and `frontend/architecture/app-foundations.md` name Next.js and react.dev because those entries are about those tools. Naming a tool in order to describe how to use it needs no licence. Neither entry reproduces their text.

## Excluded as unusable

The two screenshot folders in the raw set hold 467 UI captures. They are not in the pack: measurements cannot be read reliably from an image, so every derived entry would be TODO, and the files total roughly a gigabyte.

## Rules for new entries

1. Name the source and its licence in a `## Source` section, but only when the licence permits redistribution and commercial use.
2. If it does not, describe the idea generically, leave the name out, and add a row to `PROVENANCE.md`.
3. Summarise in your own words. Do not paste passages, config blocks or component code.
4. Record a version when the source states one. If it does not, say so rather than guessing.
5. Never add a paid or gallery source.
