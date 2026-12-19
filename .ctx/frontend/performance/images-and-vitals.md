---
title: Images and web vitals
type: guide
tags: [performance, images, web-vitals, lcp, loading]
updated: 2026-12-06
description: Load when adding images or checking a page against performance metrics.
---


# Images and web vitals

Images are usually the largest thing on a page, so they decide the headline metric.

## Images

- Lazy-load anything below the fold. Load the hero image eagerly; lazy-loading it delays the metric it defines.
- Serve a modern format such as WebP.
- Provide `srcset` so the browser picks the right file for the screen instead of downloading the desktop asset on a phone.
- Always set width and height, or an aspect ratio. Without them the page reflows when the image arrives.
- Give every meaningful image real alt text, and an empty `alt` when it is decoration.

## Vitals

Core Web Vitals affect how a page is indexed, so they are worth watching:

- Largest Contentful Paint, how long until the main content appears. Usually the hero image or headline.
- Interaction to Next Paint, how quickly the page responds to input.
- Cumulative Layout Shift, how much the content moves while loading.

Measure with Lighthouse or PageSpeed Insights.

## Honest note

No measurement has been taken for this project. These are the metrics to check, not results. Record real numbers when a page is measured, rather than asserting a score.

## Common mistakes

- Lazy-loading the hero, which delays Largest Contentful Paint.
- A sized container whose image has no dimensions, so the shift is simply moved.
- Treating a local Lighthouse run as a field measurement; it reflects your machine and network.

## Source

Bulletproof React `docs/performance.md`, MIT, and the web.dev performance overview, which is a navigation page rather than detailed guidance. See `frontend/SOURCES.md`.
