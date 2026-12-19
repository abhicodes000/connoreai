---
title: GitHub collections
type: doc
tags: [catalog, github]
stack: any
status: reviewed
verified: 2026-12-04
description: How to use GitHub as a source list without importing repositories.
---

# GitHub collections

## Use when
You are looking for a component, a SaaS starter, a design system, or an agent skill.

## Default
Save the repo URL, the license name, and the one pattern you will copy in words.

## Use instead when
You already have a golden, blueprint, or skill note for that repo. Add the URL there.

## Never
Never `git clone` a collection into `.ctx/` or `packs/`.

## Why
GitHub is the index. The note is the part the agent should load.

## Steps
1. Search one topic: React components, Next.js, SaaS starters, design systems, awesome lists, or agent skills.
2. Open the license file before you quote anything.
3. Write at most one pattern, with the repo URL and the SPDX id or license name.
4. If the license is not one you can redistribute, link the repo and write the pattern yourself.

## Done when
The note has a URL, a license name, and no vendored tree.

## Example
`bulletproof-react.md` lists `src/features` as the folder idea and names the MIT license.

## Common mistakes
Mirroring an awesome list README into the pack. Skipping the license file.

## Sources
GitHub topic pages for React, Next.js, SaaS, design systems, awesome lists, and agent skills. Linked only on 2026-12-04.

License: MIT
