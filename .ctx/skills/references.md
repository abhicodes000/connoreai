---
title: Claude skill names
type: protocol
tags: [skill, references]
source: library
updated: 2026-12-07
description: Name-only map from Claude plugin skills to the local skill to read first.
---

# Claude skill names

These names are the Claude plugin skills. Their text is not stored here. The local file in the matching row is an ordinary entry. Open it when the task matches, the same way as any other row.

| Claude plugin skill | Local entry |
| --- | --- |
| frontend-design | `.ctx/skills/frontend.md` |
| claude-md-improver, skill-creator, skill-development, writing-rules, hook-development, command-development, plugin-structure, plugin-settings, agent-development | `.ctx/skills/workflow.md` |
| attack-surface-analysis, ci-review, claude-security, hosted, install-cli, threat-model | `.ctx/skills/security.md` |
| mcp-integration, build-mcp-app, build-mcp-server, build-mcpb, custom-connector | `.ctx/skills/integrations.md` |
| session-report, project-artifact, receipts | `.ctx/skills/workflow.md` |

Manufacturing, math, hardware, champion-kit, playground, and example plugin skills have no local procedure. Name the gap instead of reconstructing one.

License: MIT. Names only. Official skill text is not included.
