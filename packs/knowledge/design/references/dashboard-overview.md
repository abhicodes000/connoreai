---
title: Dashboard overview
type: screenshot
tags: [dashboard, app-shell, dark, sidebar]
updated: 2026-12-06
description: Dark app shell with a left nav, overview cards, and a repository graph.
---


# Dashboard overview

Frame is 1920×1080 and includes browser chrome and the taskbar. Those are not part of the UI. Exact padding in px is TODO unless a number below was measured from pixels. File `dashboard-overview.png`.

## Purpose
Signed-in workspace overview: connect an agent, scan recent activity, and open indexed repositories.

## Layout
Left sidebar, then a top warning bar, then a two-column row, then a full-width repository block. Sidebar holds logo, workspace name, a search field with a `Ctrl+K` hint, nav, a community link, and the user row. Main column starts with a page title and two outline buttons on the right, plus one solid light primary button.

## Color
Sampled from the bitmap, content area only, colors bucketed to 4:
- Sidebar field: `#04100c` (most common bucket).
- Main field: `#0c1010`.
- The graph area is a dark green, not the bright accent used by the solid-accent landing family. Exact graph hex: TODO.
- The primary button is white. Exact label hex: TODO.

## Type, radius, shadow, motion
Sans-serif. Family name is not in the image: TODO. Title is larger than card titles; body is smaller and gray. Exact sizes: TODO. Cards have a hairline border and a small radius. Exact radius and shadow: TODO. This frame shows no animation.

## Components
Sidebar nav, search field, warning banner, outline and solid buttons, two stat cards, status dot, graph thumbnail, command input (`Ctrl+I`).
