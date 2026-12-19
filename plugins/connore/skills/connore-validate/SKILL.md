---
name: connore-validate
description: Use when checking that a .ctx folder is healthy, that entries are valid, or that references resolve. Does not claim a quality score.
allowed-tools: [Read, Bash]
---

# Validate the layer

Three checks, in this order. Report each result. Do not describe a failure as clean.

1. `connore doctor` checks the folder, the lock, the vault and the ignore rules.
2. `connore lint` checks frontmatter, secrets, staleness and broken refs.
3. `connore graph` lists relationships and entries nothing links to.

A clean run means the structure is intact. It does not mean the content made an agent better. That needs a measured comparison, which this skill does not run.
