---
title: Idea to spec
type: workflow
tags: [spec]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when the user has an idea and no spec yet.
---

# Idea to spec

## Use when
The request is a sentence and a blueprint exists or should.

## Default
Pick the closest blueprint. Ask only the questions it marks confirm-with-user. Write the spec from the answers.

## Use instead when
The idea is a bug. Use the bug report, not a spec.

## Never
Never start the app while the questions are unanswered. Never invent the answers.

## Why
Coding from a sentence produces a generic product.

## Steps
1. Classify the idea against the blueprints.
2. Ask at most five questions from that blueprint.
3. Write the feature spec from the answers.
4. Then follow spec-to-plan.

## Done when
The spec exists and every must-have came from the user.

## Example
They want invoicing for one team. You ask who pays, not what the logo is.

## Common mistakes
Five extra features you thought of. A wireframe before the questions.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
