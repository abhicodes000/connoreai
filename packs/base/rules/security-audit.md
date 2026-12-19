---
title: Security audit
type: playbook
tags: [security, audit]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when asked to review a change for security, not to build a feature.
---

# Security audit

## Use when
A review, a release, or the user asks what could go wrong.

## Default
Read the diff. Check auth, tenant filters, secrets, webhook signatures, and anything rendered from a user. Report findings with the file. Do not claim a clean bill beyond what you opened.

## Use instead when
The user asked to scan with an external product. Follow that product's own steps. Do not imitate it from memory.

## Never
Never say the app is secure. Never invent a finding to look thorough. Never paste a live secret into the report.

## Why
A vague pass is worse than a short list of what was actually checked.

## Steps
1. List the handlers and jobs the diff touches.
2. For each write, confirm the session and the tenant filter.
3. Search the diff for keys, tokens, and private urls.
4. Confirm webhook routes verify a signature before they write.
5. Write the findings as file, risk, and what to change.

## Done when
The report names what was checked and what was not opened.

## Example
The billing handler checks the session but the refund handler does not. That is the finding.

## Common mistakes
A green summary with no files named. Rewriting the feature while reviewing it.

## Sources
Connore pack. Not a substitute for a dedicated scanner.

License: MIT
