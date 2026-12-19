import { join } from "node:path"
import { readOptional } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"

export const CTXIGNORE = `# Folders connore skips while scanning
node_modules
.git
dist
build
.next
out
coverage
.turbo
vault
`

export const GITIGNORE_BLOCK = `# connore local state
.ctx/.signals/
.ctx/.outcomes/
.ctx/.runs/
.ctx/.lock
.ctx/vault/
`

export async function ignoreNames(root, config) {
  const names = new Set(config?.ignore || [])
  const file = await readOptional(join(root, ".ctxignore"))
  if (!file) return names
  for (const line of file.toString("utf8").split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    names.add(trimmed.replace(/^\//, "").replace(/\/$/, ""))
  }
  return names
}

export async function ensureLocalIgnores(root, report) {
  await commitWrite(join(root, ".ctxignore"), CTXIGNORE, report, ".ctxignore")
  const gitignore = join(root, ".gitignore")
  const current = await readOptional(gitignore)
  const text = current ? current.toString("utf8") : ""
  if (text.includes(".ctx/.signals/") && text.includes(".ctx/.outcomes/")) {
    report.add("skipped", ".gitignore")
    return
  }
  const next = text ? `${text.replace(/\s*$/, "\n\n")}${GITIGNORE_BLOCK}` : GITIGNORE_BLOCK
  await commitWrite(gitignore, next, report, ".gitignore")
}
