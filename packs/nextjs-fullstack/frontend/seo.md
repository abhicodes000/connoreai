---
title: SEO audit
type: doc
tags: [seo, metadata]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before shipping a public page or when asked why a page is missing from search.
---

# SEO audit

## Use when
A public page should be findable, or the user asks for an SEO pass.

## Default
Each public page has a unique title and description, a canonical url, and a sitemap that lists only pages you want crawled. Private pages are noindex.

## Use instead when
A signed-in app with no public pages. Do not add a marketing sitemap for it.

## Never
Never noindex the marketing site by accident. Never put private urls in the sitemap. Never copy a title across every page.

## Why
Agents ship a single title and a robots file that blocks the whole host.

## Steps
1. Give each public route its own title and description.
2. Add a canonical url for that route.
3. Serve sitemap.xml with the public urls only.
4. Serve robots.txt that allows the public host and points at the sitemap.
5. Add structured data only for a type you actually are, such as an article or a product, and match the visible text.

## Done when
A private route is absent from the sitemap. Two public pages do not share a title.

## Example
Pricing has its own description. The settings page sends noindex and is not in the sitemap.

## Common mistakes
One layout title for the whole site. A robots file copied from a boilerplate that disallows /.

## Sources
Connore pack. No search-console result is claimed.

License: MIT
