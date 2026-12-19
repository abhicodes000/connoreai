import { readFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { walkFiles, readOptional } from "./fs-safe.js"
import { parseFrontmatter } from "./frontmatter.js"
import { commitWrite } from "./mutate.js"
import { ctxPath, fromRoot, toPosix } from "./paths.js"
import { entryVisible } from "./index.js"

const LINK = /\[[^\]]*\]\(([^)\s]+\.md)(?:#[^)]*)?\)/g

// Typed relationship types supported by Connore's context graph.
// These are read from frontmatter fields of the same name (e.g. depends_on,
// implements, references) and turned into typed edges in the graph.
export const RELATIONSHIP_TYPES = new Set([
  "depends_on",
  "implements",
  "references",
  "belongs_to",
  "derived_from",
  "supersedes",
  "related_to",
  "produces",
  "consumes",
])

function listOf(value) {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean)
  if (typeof value === "string" && value.trim()) return [value.trim()]
  return []
}

export async function collectNodes(root, options = {}) {
  const files = []
  for (const dir of ["library", "mine", "memory"]) files.push(...(await walkFiles(ctxPath(root, dir))))
  const nodes = []
  for (const file of files) {
    if (!file.endsWith(".md")) continue
    const text = await readFile(file, "utf8")
    const data = parseFrontmatter(text)
    if (!entryVisible(data, file, options)) continue
    const links = []
    for (const match of text.matchAll(LINK)) links.push(match[1])
    const relationships = {}
    for (const type of RELATIONSHIP_TYPES) {
      const targets = listOf(data[type])
      if (targets.length) relationships[type] = targets
    }
    nodes.push({
      file,
      path: fromRoot(root, file),
      title: data.title || "",
      tags: listOf(data.tags),
      refs: listOf(data.refs),
      links,
      relationships,
    })
  }
  nodes.sort((a, b) => a.path.localeCompare(b.path))
  return nodes
}

// Entry paths are written a few ways in practice: root-relative (.ctx/...),
// relative to the entry itself (../backend/auth.md), or as a bare file name.
function resolveTarget(root, node, target, byPath) {
  const clean = toPosix(target).replace(/^\.\//, "")
  if (byPath.has(clean)) return clean
  if (byPath.has(`.ctx/${clean}`)) return `.ctx/${clean}`
  const relative = toPosix(fromRoot(root, resolve(dirname(node.file), clean)))
  if (byPath.has(relative)) return relative
  const suffix = [...byPath.keys()].filter((key) => key.endsWith(`/${clean}`))
  return suffix.length === 1 ? suffix[0] : null
}

export async function buildGraph(root, options = {}) {
  const nodes = await collectNodes(root, options)
  const byPath = new Map(nodes.map((node) => [node.path, node]))
  const edges = []
  const broken = []
  const connected = new Set()

  const connect = (from, to, kind) => {
    edges.push({ from, to, kind })
    connected.add(from)
    connected.add(to)
  }

  for (const node of nodes) {
    for (const ref of node.refs) {
      const target = resolveTarget(root, node, ref, byPath)
      if (target) connect(node.path, target, "ref")
      else broken.push(`${node.path}: refs ${ref} does not resolve to an entry`)
    }
    for (const link of node.links) {
      if (/^[a-z]+:\/\//i.test(link)) continue
      const target = resolveTarget(root, node, link, byPath)
      if (target) connect(node.path, target, "link")
      else broken.push(`${node.path}: link ${link} does not resolve to an entry`)
    }

    // Typed relationships from frontmatter (e.g. depends_on, implements).
    for (const [type, targets] of Object.entries(node.relationships)) {
      for (const target of targets) {
        const resolved = resolveTarget(root, node, target, byPath)
        if (resolved) connect(node.path, resolved, type)
        else broken.push(`${node.path}: ${type} ${target} does not resolve to an entry`)
      }
    }
  }

  const byTag = new Map()
  for (const node of nodes) {
    for (const tag of node.tags) {
      const key = tag.toLowerCase()
      if (!byTag.has(key)) byTag.set(key, [])
      byTag.get(key).push(node.path)
    }
  }
  for (const [tag, paths] of [...byTag.entries()].sort()) {
    if (paths.length < 2) continue
    for (let i = 0; i < paths.length; i += 1) {
      for (let j = i + 1; j < paths.length; j += 1) connect(paths[i], paths[j], `tag:${tag}`)
    }
  }

  const unconnected = nodes.map((node) => node.path).filter((path) => !connected.has(path))
  return { nodes, edges, broken, unconnected }
}

function foldersFromMap(text) {
  return [...text.matchAll(/^- `([^`]+)\/`$/gm)].map((match) => match[1])
}

export function renderGraphDocument(built, folders) {
  const folderLines = folders.map((dir) => {
    const parent = dir.includes("/") ? dir.slice(0, dir.lastIndexOf("/")) : "library"
    return `- \`${parent}/\` contains \`${dir}/\``
  })
  const links = built.edges
    .filter((edge) => edge.kind === "ref" || edge.kind === "link")
    .map((edge) => `- \`${edge.from}\` ${edge.kind} \`${edge.to}\``)
  const typed = built.edges
    .filter((edge) => edge.kind !== "ref" && edge.kind !== "link" && !edge.kind.startsWith("tag:"))
    .map((edge) => `- \`${edge.from}\` ${edge.kind} \`${edge.to}\``)
  const tags = new Map()
  for (const edge of built.edges) {
    if (!edge.kind.startsWith("tag:")) continue
    const tag = edge.kind.slice(4)
    if (!tags.has(tag)) tags.set(tag, new Set())
    tags.get(tag).add(edge.from)
    tags.get(tag).add(edge.to)
  }
  const tagLines = [...tags.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tag, paths]) => `- \`${tag}\`: ${[...paths].sort().map((path) => `\`${path}\``).join(", ")}`)
  const broken = built.broken.length ? built.broken.map((line) => `- ${line}`) : ["- none"]
  const entries = built.nodes.map((node) => `- \`${node.path}\``)
  return `---
title: Knowledge graph
type: graph
tags: [graph, architecture]
source: library
updated: 2026-12-07
description: Folder architecture and the links between entries. Refresh with connore graph.
---

# Knowledge graph

Folder lines are the architecture written by \`connore install\`. Reference and markdown links appear after \`connore init\` fills the curated library. Read \`.ctx/prompts/\` and run the command named there when the moment matches. Do not open \`.ctx/vault/\`.

## Folders
${folderLines.join("\n") || "- none yet"}

## Entries
${entries.join("\n") || "- none yet"}

## Links
${links.join("\n") || "- none yet"}

## Typed Relationships
${typed.join("\n") || "- none yet"}

## Tags
${tagLines.join("\n") || "- none yet"}

## Broken
${broken.join("\n")}
`
}

export async function saveGraph(root, report, options = {}) {
  const built = await buildGraph(root, options)
  const map = await readOptional(join(root, ".ctx", "library", "MAP.md"))
  const folders = map ? foldersFromMap(map.toString("utf8")) : []
  await commitWrite(join(root, ".ctx", "GRAPH.md"), renderGraphDocument(built, folders), report, ".ctx/GRAPH.md")
  return built
}
