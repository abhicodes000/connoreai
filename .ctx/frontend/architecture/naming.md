---
title: Naming and imports
type: rule
tags: [naming, conventions, imports, files]
updated: 2026-12-06
description: Load before creating a file, naming a symbol, or writing an import path.
---


# Naming and imports

Consistency here costs nothing and saves every later search.

## Files and folders

- Name files and folders in `kebab-case`. One convention, enforced, beats a tasteful mix.
- Name the file after what it exports: `user-profile.tsx` exports `UserProfile`.
- Keep test folders as `__tests__` beside the code they cover.
- This is lintable. A filename and folder naming rule in ESLint catches drift before review does.

## Symbols

- Components in `PascalCase`, hooks as `useThing`, everything else in `camelCase`.
- Constants that are genuinely fixed go in `SCREAMING_SNAKE_CASE`; a value computed once does not.
- Booleans read as assertions: `isLoading`, `hasAccess`, `canEdit`. Not `loading` on a prop that might be a string.
- Event handlers are `handleX` in the component and `onX` as the prop.

## Imports

- Configure an absolute import alias and use it. `@/components/button` survives a file move; `../../../components/button` does not.
- One alias, `@/*` mapped to `src/*`, is enough. Several aliases invite confusion about what came from `node_modules`.
- Set it in `tsconfig.json` under `compilerOptions.paths`, and make the bundler agree, or imports resolve in the editor and fail at build.
- Use a relative import only inside the same feature folder, where the files move together.

## Never

1. Never mix naming conventions within one folder because an existing file got it wrong. Fix the file.
2. Never alias so deeply that the import hides which layer it crossed. See `frontend/architecture/import-boundaries.md`.
3. Never name a file `index.ts` purely to shorten an import. It makes every tab say `index`.

## Source

Bulletproof React `docs/project-standards.md`, MIT. Summarised. See `frontend/SOURCES.md`.
