---
title: Versioned documentation
type: doc
tags: [catalog, docs]
stack: any
status: reviewed
verified: 2026-12-04
description: Store a docs note with the library version in the filename.
---

# Versioned documentation

## Use when
An agent is about to call a framework or a web API.

## Default
Write `.ctx/mine/catalog/docs/<library>-<version>.md` after you open that version's docs.

## Use instead when
You only need a project rule, not a framework API. Use a coding-rules note.

## Never
Never save an undated "Next.js docs" note. Never paste a whole docs page.

## Why
Agents call APIs that moved. The version in the filename is the check.

## Steps
1. Open the docs for the version this repo installs. Context7 or `llms.txt` is fine if it shows that version.
2. For Next.js, React, TypeScript, or MDN, record the version or the page date.
3. Write the one call you will use, in your own words, plus the URL.
4. Replace the note when you upgrade. Do not keep two versions without saying which one this repo uses.

## Done when
The filename contains the version, and the note contains the URL you read.

## Example
`nextjs-16.md` describes one Route Handler call and links the v16 docs page.

## Common mistakes
A note named `nextjs.md` with no version. A copied docs chapter.

## Sources
Context7, llms.txt, Next.js docs, React docs, TypeScript docs, MDN. Linked only on 2026-12-04. Pages not copied.

License: MIT
