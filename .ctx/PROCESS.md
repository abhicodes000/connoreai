---
title: Process the inbox
type: process
tags: [inbox, index]
updated: 2026-12-06
description: Steps an agent follows when asked to process .ctx/inbox.
---


# Process the inbox

Read this file, then the files in `inbox/`. Write only inside `.ctx/`. Do not edit the user's originals outside this folder.

1. List every inbox file before moving anything.
2. Classify each one: screenshot, component (`.tsx` / `.jsx`), stylesheet, backend note, or doc.
3. Screenshots go to `design/references/<slug>.png` with a `<slug>.md` spec: purpose, layout, measured colors, type, radius, shadow, motion, components. Mark anything you did not measure as TODO. Name the slug for the layout's function, never for the site it came from, and record the origin in `PROVENANCE.md`.
4. Components that are already in `components/ui-primitives` stay there. New app components go to `components/custom` with a short md (props, when, one example).
5. Do not copy effect-library source into the pack when its licence forbids redistribution. Add an install line to `components/motion-effects/README.md` instead. See that file for the terms.
6. Backend notes go under `backend/`. Page recipes go under `frontend/page-blueprints/`.
7. If a new color, font, or radius disagrees with `design/tokens.md`, add a conflict line. Do not average them.
8. Add frontmatter to every new md: title, type, tags, updated, description. Keep it under 60 lines. Keep third-party brand names out of titles, tags and file names unless the entry is about that tool.
9. Rebuild `INDEX.md` from the frontmatter, leaving `PROVENANCE.md` out of it. Remove the inbox file only after its curated copy exists.
10. Load only the index rows you need on later tasks. Do not read the whole tree.
