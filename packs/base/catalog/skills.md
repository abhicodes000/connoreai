---
title: Coding rules and agent skills
type: doc
tags: [catalog, skills]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to read agent instructions, then write a rule this repo will follow.
---

# Coding rules and agent skills

## Use when
You want a standing rule for names, tests, security, or review.

## Default
Write one rule in `.ctx/mine/catalog/coding-rules/<name>.md` or one skill in `.ctx/mine/catalog/skills/<name>.md`.

## Use instead when
The pack already has the rule. Load that file. Do not copy it into mine.

## Never
Never paste an Awesome list, a Cursor rules repo, or an Anthropic skill file in full.

## Why
A rule the agent can open beats a link dump it will not read.

## Steps
1. Read AGENTS.md examples, Anthropic's skill format, or a public Cursor rules collection for shape only.
2. Write the rule as Use when, Default, and Never.
3. Keep it under 60 lines.
4. Name the upstream URL if you adapted the idea.

## Done when
The file states one Default and one Never, with no copied prompt block.

## Example
`errors.md` says "return 400 for a bad field; never return the stack."

## Common mistakes
Dropping `awesome-cursorrules` into `.ctx/`. A skill that says "be careful" and nothing else.

## Sources
AGENTS.md, Anthropic skills, Awesome Copilot, Awesome Cursor Rules, public AGENTS.md examples. Linked only on 2026-12-04.

License: MIT
