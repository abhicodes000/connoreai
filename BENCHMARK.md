# Connore Benchmark Methodology

## Objective

Determine whether Connore improves AI agent performance on realistic software engineering tasks.

## Configurations

### A — Plain project
The agent receives the repository without Connore or any structured context system.

### B — Structured context (ICM-inspired)
The agent receives a manually prepared structured workspace with catalogs, sequences, records and architecture documentation.

### C — Current Connore
The agent receives the repository with Connore's generated `.ctx/` architecture and retrieval functionality.

### D — Connore with full lifecycle
The agent receives the repository and uses Connore's architecture, task-aware retrieval, provenance, freshness checks and lifecycle capabilities.

## Test Projects

| Project | Type | Description |
|---------|------|-------------|
| Project 1 | Next.js / React | Frontend application with components, routing, state management |
| Project 2 | Node.js backend | API server with database, authentication, business logic |
| Project 3 | Python application | CLI tool or web service with data processing |

## Benchmark Tasks

1. Add a new frontend component following existing conventions.
2. Add an API endpoint following existing backend architecture.
3. Fix a bug involving multiple related files.
4. Modify an existing feature without breaking dependencies.
5. Identify and explain an architectural decision.
6. Resume an unfinished task using a generated handoff.
7. Switch to a different model and continue the same task.

Each task has predefined acceptance criteria and tests.

## Evaluation Metrics

- Task completion rate
- Acceptance-test pass rate
- Functional correctness
- Architecture and convention compliance
- Retrieval precision and recall (where ground truth available)
- Input and output tokens
- Time to completion
- Number of unnecessary files read
- Regressions introduced
- Handoff continuation success
- Context freshness and accuracy

## Experimental Controls

- Identical task instructions across configurations
- Same model and model settings within each comparison
- Equivalent starting repository states
- Consistent execution permissions
- Comparable context/token budgets
- Independent fresh sessions
- Repeat important tasks where practical
- No hidden information given to one configuration

## Data Collection

Raw observations stored in `benchmark-data.json`. Calculated metrics in `RESULTS.md`.

## Known Limitations

- Shelf schemas are declarative (schema name stored in frontmatter) but do not enforce field-level validation at record creation time. This is a documented limitation; enforcement would require a schema validation layer that is out of scope for Stage 4.
- Change detection relies on git; returns empty results in non-git projects.
- Fresh-agent evaluation provides a reproducible manual package, not automated agent execution.
- No circular dependency detection for sequence stage dependencies.