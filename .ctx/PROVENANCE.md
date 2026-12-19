---
title: Provenance register
type: doc
tags: [internal, licensing, provenance]
updated: 2026-12-06
description: Internal record of where restricted-source material came from. Not part of a distributable pack.
---


# Provenance register

Internal only. This file is deliberately absent from `INDEX.md` and must not ship inside a pack. It exists so the origin of every restricted-source item can be traced; the entries themselves carry no such names.

Renaming does not grant rights. Nothing here becomes redistributable because its file name changed.

## Reference layouts

Captures of three third-party sites, kept locally for layout study. Do not republish the images or copy their marketing wording.

| Entry in `design/references/` | Captured from |
| --- | --- |
| `hero-accent-curtain`, `logo-cloud-grid`, `feature-split-checklist`, `benefit-card-grid`, `pricing-three-card`, `faq-split-accordion`, `cta-centered`, `footer-two-column` | `getachilles.framer.ai` |
| `hero-split-media`, `logo-row-ruled`, `steps-ruled-grid`, `cta-split-media`, `footer-four-column` | `try-nocturna.framer.website` |
| `dashboard-overview` | `app.graphify.com` |

The `.md` specs describe structure and measured colour only. Quoted marketing copy, author credits and brand names were removed when the folder was renamed from `design/screenshots/` on 2026-12-06.

## Restricted written sources

| Used by | Source | Restriction |
| --- | --- | --- |
| `components/motion-effects/README.md` | React Bits (David Haz) | MIT plus Commons Clause: usable in an app, not sellable or redistributable, so no source is vendored. The install commands keep the package name because they will not resolve otherwise. |
| `frontend/layout/responsive.md` | Every Layout | Paid book. Only the public sales page was in the raw set. Nothing from the book is reproduced; the entry uses the general, widely held argument for algorithmic layout. |

## Renames applied 2026-12-06

- `design/screenshots/` to `design/references/`, all 14 `.md` and 14 `.png` renamed by function.
- `components/shadcn/` to `components/ui-primitives/`. MIT, so this was preference rather than obligation; `LICENSE` and the copyright notice stay because the `.tsx` source was copied.
- `components/react-bits/` to `components/motion-effects/`.
- `frontend/nextjs/` to `frontend/rendering/`, and the Zustand entry to `frontend/state/client-store.md`. Both are permissive; the tool names remain in the body because those entries are about those tools.

## Raw originals

The raw download folder sits outside the repo and is not committed. Its files carry meaningless auto-generated names; the mapping is not reproduced here because the originals are not used by the pack.
