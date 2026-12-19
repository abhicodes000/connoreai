---
title: TypeScript conventions
type: rule
tags: [typescript, types, props, safety]
updated: 2026-12-06
description: Load when typing props, API payloads, or a shared utility.
---


# TypeScript conventions

TypeScript catches issues during refactors that nothing else will. It checks at build time and prevents no runtime failure, so treat it as a refactoring tool, not a guarantee.

## Always

1. Infer types from one source of truth. Derive API types from the response schema; derive form types from the validation schema. Do not maintain a parallel interface.
2. Type props as an explicit interface or type next to the component, and export it when the component is shared.
3. Model mutually exclusive states as a discriminated union, not as several optional fields. A union makes the impossible state uncompilable.
4. Give functions a return type when they are exported. Inference inside a file is fine; across a boundary it drifts silently.
5. When refactoring, update the type declarations first, then work through the errors. That is the whole value of having them.

## Never

1. Never use `any` to move on. If the shape is genuinely unknown, use `unknown` and narrow it.
2. Never cast with `as` to silence an error. A cast asserts you know better than the compiler, which is rarely true at that moment.
3. Never use a non-null assertion on data that came from the network.
4. Never type a prop as `string` when it is one of four values. Use the union.

## Enums and unions

Prefer a union of string literals to an enum. It is simpler, erases at build, and compares against plain strings without conversion.

## Strictness

Turn `strict` on at the start. Adding it to a mature codebase is a project; starting with it is free.

## Common mistakes

- A shared type defined in the component that needs it, then imported upward, inverting the dependency.
- Optional props that are actually required in half the call sites, discovered only at runtime.

## Source

Bulletproof React `docs/project-standards.md`, MIT. Summarised. See `frontend/SOURCES.md`.
