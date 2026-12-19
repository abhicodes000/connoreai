# Changelog

All notable changes to this package. Dates are the day the version was published.

## Unreleased

### Added
- Outcome loop v1: local selection/outcome events in `.ctx/.outcomes/events.jsonl`, `connore outcome <signal> [--row path]`, `connore outcomes explain <path>`, `connore outcomes proposals`, row identity (frontmatter id or path) + content hash, shadow-first bounded search adjustment that never demotes mine below library.
- Automatic selection capture: `connore search` records its top hits as `recommended` selections (related hits as `indexed`) under a run ID returned in text and `--json` output, without storing the query; repeat searches in one run are deduped, capture is best-effort and never fails search, and it can be disabled with `--no-capture` or `outcomes.capture: false`. `connore outcome <signal>` without `--run` attaches to the most recent captured run within 24 hours.
- `connore graph` reports relationships from `refs`, markdown links and shared tags, and lists broken references and unconnected entries.
- `connore packs` lists the packs that ship with the package and marks the installed one.
- `--version`, `-v`, `--help` and `-h`.
- `connore lint` now checks the project's own entries when `.ctx/` exists: missing frontmatter, empty or stub descriptions, types outside the allowed list, secrets, duplicate titles, broken references, long entries and stale dates. Errors exit 1; `--strict` also fails on warnings. Outside a project it still lints the shipped packs.
- `connore log` appends a dated line to `.ctx/mine/journal.md` as well as recording the signal, and accepts `note` alongside `decision`, `fix` and `failure`.
- `INDEX.md` has a Tokens column with a rough size estimate per entry.
- `.ctx/config.json` records the installed `pack`.
- `main` is exported from `src/cli.js` as an alias of `run`.
- A GitHub Actions workflow running `node --test` on Linux, macOS and Windows against Node 18, 20 and 22.

### Fixed
- `connore update` refreshes the pack recorded at init instead of always using the default pack, and refreshes the pointer files for the configured tools.
- The run manifest is now written when a run opens and rewritten before each change, instead of only at the end. A run that is interrupted part-way leaves a manifest marked `complete: false`, so `connore undo` reverses those writes rather than skipping them and reversing an older run. `undo` itself does not open a manifest, so it cannot read its own.

## 0.1.1

### Added
- `connore memory` writes dated notes for seven context types. Files are created on first note, and empty ones are neither created nor indexed.
- `connore catalog` counts local reference captures under `.ctx/mine/catalog/`. The capture guide ships in the package but is not copied into a project and is kept out of the index.

## 0.1.0

- First published release: `init`, `add`, `update`, `list`, `index`, `search`, `lint`, `doctor`, `hook`, `undo`, `log`, `plan`, `learn`, `review` and `stats`.
