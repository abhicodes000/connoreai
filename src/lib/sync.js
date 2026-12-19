import { readFile } from "node:fs/promises"
import { join, relative } from "node:path"
import { readOptional, walkFiles } from "./fs-safe.js"
import { parseFrontmatter } from "./frontmatter.js"
import { commitRemove, commitWrite } from "./mutate.js"
import { fromRoot, toPosix } from "./paths.js"

function isDraft(bytes, includeDrafts) {
  if (includeDrafts) return false
  const data = parseFrontmatter(bytes.toString("utf8"))
  return data?.status === "draft"
}

export async function syncTree(source, dest, root, { overwrite, report, includeDrafts = false }) {
  const expected = new Set()
  for (const file of await walkFiles(source)) {
    const rel = relative(source, file)
    if (toPosix(rel).startsWith("catalog/")) continue
    const src = await readFile(file)
    if (file.endsWith(".md") && isDraft(src, includeDrafts)) continue
    expected.add(toPosix(rel))
    const target = join(dest, rel)
    const display = fromRoot(root, target)
    if (!overwrite && (await readOptional(target))) {
      report.add("skipped", display)
      continue
    }
    await commitWrite(target, src, report, display)
  }
  if (!overwrite) return
  for (const file of await walkFiles(dest)) {
    const rel = toPosix(relative(dest, file))
    if (rel === "MAP.md" || expected.has(rel)) continue
    await commitRemove(file, report, fromRoot(root, file))
  }
}
