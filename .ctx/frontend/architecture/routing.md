---
title: Routing
type: guide
tags: [routing, routes, navigation, lazy, guards]
updated: 2026-12-06
description: Load when adding a route, a nested layout, or a protected area.
---


# Routing

Routes are the application's public shape. Keep them in one place and keep them thin.

## Structure

- Declare routes in `app/routes/`, mirroring the URL. A reader should map a path to a file without searching.
- A route file wires things together: it reads params, calls a feature's hook, and renders a feature component. Business logic lives in the feature, not the route.
- Nest layouts for shared chrome. A sidebar, a header, or an auth shell is a parent route, not a wrapper repeated in every child.
- Group protected routes under one parent so the check exists once.

## Params and data

- Validate params. An id from the URL is user input, not a guarantee.
- Prefetch in the route rather than in the component when the router supports it. Fetching after render creates a waterfall; see `frontend/architecture/app-foundations.md`.
- Keep filter and sort state in the URL when the user would expect to share or reload it. Keep transient UI state out of it.

## Code splitting

Split at the route boundary, not below it, unless a specific component is heavy. Give each lazy route a fallback that holds the layout. See `frontend/performance/code-splitting.md`.

## Guards

- A route guard decides whether to render, redirect, or show a forbidden state. It is not a security boundary; the server enforces access. See `frontend/architecture/security.md`.
- Redirect unauthenticated users to sign-in with a return path, so they land where they intended.
- Render a real forbidden state for a signed-in user without permission. Redirecting them to the dashboard looks like a bug.

## Common mistakes

- Fetching and rendering a 404 for a valid id because the param was read before the loader resolved.
- A guard duplicated in every child route, so adding a route silently leaves it open.
- Route components that grow into feature components, which makes them impossible to test or reuse.

## Source

Bulletproof React `docs/project-structure.md` and `docs/performance.md`, MIT, plus the router guidance in react.dev. See `frontend/SOURCES.md`.
