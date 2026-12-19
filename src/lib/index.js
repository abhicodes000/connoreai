import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { exists, readOptional, walkFiles } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { parseFrontmatter } from "./frontmatter.js"
import { ctxPath, fromRoot } from "./paths.js"
import { estimateTokens } from "./tokens.js"
import { contentHash } from "./outcomes.js"

export function entryVisible(data, file, { includeDrafts = false } = {}) {
  if (!data) return false
  const path = file.replace(/\\/g, "/")
  if (path.includes("/_proposed/") || path.includes("/_rejected/") || path.includes("/vault/")) return false
  if (path.includes("/library/catalog/")) return false
  if (data.status === "proposed" || data.status === "rejected") return false
  if (data.status === "draft" && !includeDrafts) return false
  return true
}

export async function collectEntries(root, options = {}) {
  const files = []
  for (const dir of [ctxPath(root, "library"), ctxPath(root, "mine"), ctxPath(root, "memory"), ctxPath(root, "prompts"), ctxPath(root, "skills")]) {
    files.push(...(await walkFiles(dir)))
  }
  const processFile = ctxPath(root, "PROCESS.md")
  if (await exists(processFile)) files.push(processFile)
  const startFile = ctxPath(root, "START.md")
  if (await exists(startFile)) files.push(startFile)
  const graphFile = ctxPath(root, "GRAPH.md")
  if (await exists(graphFile)) files.push(graphFile)

  const entries = []
  for (const file of files) {
    if (!file.endsWith(".md")) continue
    const text = await readFile(file, "utf8")
    const data = parseFrontmatter(text)
    if (!entryVisible(data, file, options)) continue
    if (file.replace(/\\/g, "/").includes("/memory/") && !/^## \d{4}-\d{2}-\d{2}\s*$/m.test(text)) continue
    const entryPath = fromRoot(root, file)
    entries.push({
      id: data.id || entryPath,
      hash: contentHash(text),
      tier: entryPath.includes("/mine/") ? 0 : 1,
      path: entryPath,
      type: data.type || "",
      tags: Array.isArray(data.tags) ? data.tags.join(", ") : data.tags || "",
      tokens: estimateTokens(text),
      description: data.description || "",
    })
  }
  // A mine file with the same path under library replaces that library row.
  const chosen = new Map()
  for (const entry of entries) {
    const match = /^\.ctx\/(?:library|mine)\/(.+)$/.exec(entry.path)
    const key = match ? match[1] : entry.path
    const prev = chosen.get(key)
    if (prev && prev.path.includes("/mine/") && !entry.path.includes("/mine/")) continue
    chosen.set(key, entry)
  }
  const visible = [...chosen.values()]
  visible.sort((a, b) => a.path.localeCompare(b.path))
  const start = visible.filter((entry) => entry.path === ".ctx/START.md")
  const rest = visible.filter((entry) => entry.path !== ".ctx/START.md")
  return [...start, ...rest]
}

export function renderIndex(entries) {
  const lines = [
    "# Index",
    "",
    "Read .ctx/START.md before new work. Load only the entries relevant to the task. Prefer text specs over opening images.",
    "",
    "Tokens is a rough size estimate, not an exact count.",
    "",
    "| Path | Type | Tags | Tokens | Description |",
    "| --- | --- | --- | --- | --- |",
  ]
  for (const entry of entries) {
    lines.push(`| \`${entry.path}\` | ${entry.type} | ${entry.tags} | ${entry.tokens ?? 0} | ${entry.description} |`)
  }
  lines.push("")
  return lines.join("\n")
}

export async function rebuildIndex(root, report, options = {}) {
  const file = join(root, ".ctx", "INDEX.md")
  const next = renderIndex(await collectEntries(root, options))
  const current = await readOptional(file)
  const currentText = current ? current.toString("utf8") : null
  if (currentText === next) {
    report.add("skipped", ".ctx/INDEX.md")
    return
  }
  await commitWrite(file, next, report, ".ctx/INDEX.md")
}
