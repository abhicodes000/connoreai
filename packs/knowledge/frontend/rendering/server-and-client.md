---
title: Server and client components
type: guide
tags: [nextjs, server-components, use-client, rendering]
updated: 2026-12-06
description: Load when choosing where a Next.js App Router component runs.
---


# Server and client components

Next.js App Router only. Nothing here applies to a React SPA or the Pages Router.

Components are server components by default. `'use client'` marks the boundary where client code starts, and everything imported below it becomes client code too.

## Use a client component when you need

- State and event handlers, such as `onClick` or `onChange`.
- Lifecycle effects, such as `useEffect`.
- Browser-only APIs: `localStorage`, `window`, `navigator`.
- Custom hooks that rely on any of the above.

## Use a server component when you need

- To fetch data close to the source, from a database or API.
- To use API keys and tokens without exposing them to the browser.
- To send less JavaScript to the client.
- To improve First Contentful Paint and stream content progressively.

## Rules

- Push `'use client'` as far down the tree as it will go. Marking a layout client-side pulls the whole page with it.
- Fetch in the server component and pass the result as props to the interactive child.
- Keep props passed across the boundary serialisable. Functions and class instances do not cross.
- Error boundaries must be client components.
- Server components require a zero-runtime styling solution. See `frontend/components/library-choice.md`.

## Common mistakes

- A `'use client'` at the top of a page because one button needs a handler.
- Reading a secret in a component that is, or later becomes, client-side.
- Fetching in a client child with an effect when the parent could have fetched on the server.

## Version note

Describes the App Router as documented in the Next.js docs snapshot in the raw set, dated 2026-05-13 in its own frontmatter. Confirm against the installed version.

## Source

Next.js documentation, "When to use Server and Client Components?". Summarised. See `frontend/SOURCES.md`.
