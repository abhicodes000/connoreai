---
title: Design token structure
type: design-token
tags: [tokens, naming, structure, dtcg]
updated: 2026-12-06
description: Load when naming tokens or defining a token file, not for this project's values.
---


# Design token structure

How to structure tokens. The project's actual values live in `design/tokens.md`, and conflicts there are recorded, never averaged.

## A token

An object with a `$value` property is a token. The parent object's key is its name. A token needs a name and a value; `$type` declares what kind of value it is.

Names are case-sensitive strings. `$value` is reserved and cannot be used as a name.

## Groups

Nest tokens in groups to express hierarchy. A group is any object without `$value`. Group properties such as `$type` apply to the tokens inside, so a colour group declares `$type` once.

## Types

The specification defines colour, dimension, font family, font weight, duration, cubic Bézier and number, and allows composite types built from them. A colour value records its colour space and components rather than a single hex string, so the same token can target wider gamuts.

## Aliases

A token may reference another token instead of holding a literal. Use an alias for every semantic token: `color.surface.default` points at a palette entry. Changing a theme then edits the palette, not every usage.

## Rules

- Name tokens by role, not appearance. `color.text.muted` survives a redesign; `color.gray-500` does not.
- Keep one primitive layer of raw values and one semantic layer of aliases above it.
- Do not encode the component in a primitive token. `color.button.bg` belongs in the semantic layer.
- When two sources disagree on a value, record both with their contexts. Never average them.

## Common mistakes

- Semantic tokens that hold literals, so a theme change means a find and replace.
- Tokens named after a figure in a design file, which breaks when the file changes.

## Source

Design Tokens Community Group technical reports, `format/design-token.md`, `format/groups.md` and `format/types.md`, under the W3C Software and Document License. Summarised. See `frontend/SOURCES.md`.
