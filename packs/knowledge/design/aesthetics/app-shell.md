---
title: App shell profile
type: design-token
tags: [aesthetic, dashboard, app-shell, dark, sidebar]
updated: 2026-12-06
description: Load only after match.md selects a signed-in app rather than a marketing page.
---


# App shell profile

A dense signed-in workspace. Darker than the marketing profiles, and it does not use their accent button.

## Measured colour

Sampled from the dashboard reference, content area, bucketed:

- Sidebar field: `#04100c`.
- Main field: `#0c1010`.
- The graph area is a dark green, not the marketing button green. Exact hex: TODO.
- Primary button is white. Exact label hex: TODO.
- Body is smaller and gray. Exact gray: TODO.

## Aesthetic

- Left sidebar: logo, workspace, search with a shortcut, nav, user row.
- Main column: title, a short toolbar, then cards. Cards use a hairline border and a small radius.
- One white primary button. Other toolbar buttons are dark with a light border.
- Status is a dot plus a word, not a large accent pill.

## Structure to load

`design/references/dashboard-overview.md` and `frontend/page-blueprints/app-shell.md`. What the overview should read is in `workflows/dashboard.md`; this profile is only the visual.

## Do not

Do not use the marketing accent `#06e27a` on this shell. Do not restyle it as a landing page with a hero and a logo cloud.

## Source

Pixel samples already recorded in `design/tokens.md` and `design/references/dashboard-overview.md`. No new measurement.
