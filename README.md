# connore

Local context folder for AI coding agents. `.ctx/` is plain markdown and images. The agent reads `INDEX.md` and opens only the rows that match the task.

The command is `connore`. This package used to be published as `ctxfiles`.

## Install

```
npm install -g connore
connore install
connore init
```

`install` creates the folder map, skill notes, routes, and pointers. `init` copies the curated library into those folders. Without a global install: `npx connore install` then `npx connore init`. Use a global install before `connore init --hooks`, because the Claude Code hook runs `connore hook`.

## Commands

```
connore install [--tools ...] [--hooks] [--dry-run] [--json]
connore init [--tools ...] [--pack knowledge] [--hooks] [--dry-run] [--json]
connore add <path> [--type t] [--tags a,b] | edit mine/<f>.md [--text t] | remove mine/<f>.md
connore update [--pack name] [--include-drafts] [--dry-run]
connore list | index | hook | doctor | undo | stats | packs
connore lint [--strict] | graph [--include-drafts]
connore log <decision|fix|failure|note> "text" [--files a,b]
connore memory [project|architecture|decision|agent|preferences|task|knowledge] ["text"]
connore catalog
connore learn [--yes] [--input file]
connore review [accept|reject|edit <id>]
connore search "query" [--related] | routes | handoff ["note"]
connore plan init <blueprint> | status | next | done <task>
```

`install` writes the folder tree, `.ctx/GRAPH.md`, `.ctx/skills/`, `.ctx/prompts/`, `.ctx/routes.md`, and the tool pointers. It does not copy the curated notes. `init` fills `.ctx/library/` from the `knowledge` pack and refreshes the graph. A person or an agent can still run one command; the matching file in `.ctx/prompts/` says when. `--pack frontend`, `base`, or `nextjs-fullstack` selects a smaller pack. Drafts stay out unless you pass `--include-drafts`. `packs/base/catalog/` is not copied.

`update` makes `library/` match the pack recorded at init. It never changes `mine/` or `inbox/`. `undo` restores the last run. `memory` writes one dated note under `.ctx/memory/`. `catalog` counts notes under `.ctx/mine/catalog/`.

`lint` checks your entries when `.ctx/` exists and the shipped packs when it does not. Errors exit 1; `--strict` also fails on warnings. `graph` resolves `refs`, markdown links and shared tags, and reports broken references. `log` appends a dated line to `.ctx/mine/journal.md`.

Nothing leaves your machine. The CLI makes no network calls; your agent still talks to its own model provider.

## Publish

From this repo, after `npm login`:

```
npm test
npm publish --access public
```

`prepublishOnly` runs the tests again. The tarball is the CLI, `packs/` (including `knowledge`) and `plugins/connore`. The private provenance note is not part of the package.
