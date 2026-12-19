---
title: Build tool and rendering strategy
type: guide
tags: [architecture, build, vite, rendering, ssr]
updated: 2026-12-06
description: Load when starting an app or choosing between SPA, SSR, SSG and RSC.
---


# Build tool and rendering strategy

Starting from scratch means building your own framework over time. That is a valid choice, but make it deliberately.

## Build tools

Vite, Parcel and Rsbuild all give a dev server, a production build, fast refresh, JSX and TypeScript. Each starts you with a client-only single-page app. Metro is the bundler for React Native and lacks much of what these offer, so use it only when the project targets native.

A build tool does not give you routing, data fetching, styling or a rendering strategy. Those are separate decisions.

## Rendering strategies

- **SPA** loads one HTML page and updates it as the user interacts. Simplest to start, slowest first load. This is the default for every build tool above.
- **Streaming SSR** renders on the server and sends rendered HTML. Faster, substantially more to set up and maintain.
- **SSG** generates HTML at build time. Fast, but more moving parts than SSR for content that changes.
- **RSC** mixes build-time, server-only and interactive components in one tree. Currently needs deep expertise.

Choose per route, not per app. A marketing page suits SSG while a feed suits SSR, and the router is what makes that possible, so pick a router that supports it.

## Waterfalls

Fetching data inside a component after it renders creates a waterfall: the code loads, then the data loads, in sequence. Prefetch in a route loader or on the server so both happen at once. This is the most common reason a technically correct page feels slow.

## When to use a framework instead

If the app will plausibly need SSR, SSG or RSC, a framework already solves it. Rolling your own also makes help harder to find, because your routing and fetching are unique to you.

## Related

`frontend/performance/code-splitting.md`, `frontend/rendering/server-and-client.md`.

## Source

react.dev, "Build a React app from Scratch". The saved file carries no licence header; attribute react.dev and keep wording original. See `frontend/SOURCES.md`.
