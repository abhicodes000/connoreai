import { join } from "node:path"
import { readConfig } from "../lib/config.js"
import { exists, readOptional, walkFiles } from "../lib/fs-safe.js"
import { lockIsStale } from "../lib/lock.js"
import { secretHits } from "../lib/secrets.js"
import { readFile } from "node:fs/promises"

export async function doctor(root) {
  const problems = []
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) {
    return ["No .ctx/ folder. Run connore install first."]
  }
  try {
    const { config } = await readConfig(root)
    if (!config) problems.push("missing .ctx/config.json")
    else if (config.schemaVersion !== 1) problems.push(`schemaVersion is ${config.schemaVersion}`)
  } catch (error) {
    problems.push(error.message)
  }
  const lock = await readOptional(join(root, ".ctx", ".lock"))
  if (lock) {
    try {
      const parsed = JSON.parse(lock.toString("utf8"))
      if (!lockIsStale(parsed)) problems.push(`a run holds .ctx/.lock (pid ${parsed.pid})`)
    } catch {
      problems.push(".ctx/.lock is not valid JSON")
    }
  }
  if (!(await exists(join(root, ".ctx", "vault")))) problems.push("missing .ctx/vault")
  if (!(await exists(join(root, ".ctx", "routes.md")))) problems.push("missing .ctx/routes.md. Run connore routes.")
  if (!(await exists(join(root, ".ctx", "prompts", "search.md")))) problems.push("missing .ctx/prompts. Run connore init to add command prompts.")
  if (!(await exists(join(root, ".ctx", "skills", "frontend.md")))) problems.push("missing .ctx/skills. Run connore install to add task skills.")
  if (!(await exists(join(root, ".ctx", "library", "MAP.md")))) problems.push("missing .ctx/library/MAP.md. Run connore install.")
  if (!(await exists(join(root, ".ctx", "GRAPH.md")))) problems.push("missing .ctx/GRAPH.md. Run connore graph.")
  if (!(await exists(join(root, ".ctx", "prompts", "install.md")))) problems.push("missing .ctx/prompts/install.md. Run connore install.")
  const gitignore = await readOptional(join(root, ".gitignore"))
  if (!gitignore || !gitignore.toString("utf8").includes(".ctx/.signals/")) {
    problems.push(".gitignore is missing the connore local-state block")
  }
  for (const dir of ["library", "mine"]) {
    for (const file of await walkFiles(join(root, ".ctx", dir))) {
      if (!file.endsWith(".md")) continue
      const hits = secretHits(await readFile(file, "utf8"))
      if (hits.length) problems.push(`${file} looks like a secret (${hits.join(", ")})`)
    }
  }
  return problems
}
