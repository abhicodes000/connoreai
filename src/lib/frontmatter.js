export function parseFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n")
  if (!normalized.startsWith("---")) return null
  const end = normalized.indexOf("\n---", 3)
  if (end === -1) return null
  const block = normalized.slice(normalized.indexOf("\n") + 1, end)
  const data = {}
  for (const line of block.split(/\r?\n/)) {
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    if (!match) continue
    const value = match[2].trim()
    if (value.startsWith("[") && value.endsWith("]")) {
      data[match[1]] = value
        .slice(1, -1)
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    } else data[match[1]] = value.replace(/^["']|["']$/g, "")
  }
  return data
}

export function today() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export function twinStub({ title, type, tags, date }) {
  const tagList = tags.length ? tags.join(", ") : "TODO"
  return `---
title: ${title}
type: ${type}
tags: [${tagList}]
source: user
updated: ${date}
description: TODO
---

# ${title}

## Purpose
TODO

## Layout
TODO

## Colors
TODO hex values.

## Type
TODO font and sizes.

## Spacing
TODO

## Radius
TODO

## Shadows
TODO

## Animation
TODO

## Components
TODO
`
}
