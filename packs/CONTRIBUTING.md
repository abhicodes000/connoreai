# Writing a connore entry

An entry is a direction, not a dump of a doc site. Reference says how something works. Direction says what to do here. Evidence is the example that proves the direction.

## Rubric

A reviewed entry:

- stays under 60 lines
- uses concrete values (status codes, file paths, commands), not adjectives like "robust" or "simple"
- has a Default and a Never
- has `verified: YYYY-MM-DD` for the day the sources were read
- has a `License:` line
- has no `TODO` once `status: reviewed`

A draft only needs frontmatter: `title`, `type`, `tags`, `stack`, `status: draft`, `verified`, `description`.

`connore update` and the index skip `status: draft` unless you pass `--include-drafts`.

## Headings

Use when, Default, Use instead when, Never, Why, Steps, Done when, Example, Common mistakes, Sources.

## What not to copy

Write the note yourself. Do not paste doc pages, blog posts, or proprietary snippets. Name the source and the date you read it. If you vendor a file, put its license in the next line.

Do not pin a package version from memory. If a version matters, check the current docs and set `verified` to that day.

## Review

Set `status: reviewed` only after you have read the entry against this rubric and run `connore lint`.
