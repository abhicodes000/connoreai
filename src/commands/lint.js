import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { lintPacks, lintProject } from "../lib/lint.js"

// Inside a project, lint the entries on disk. In this repo (no .ctx/), lint the
// packs that ship with the package.
export async function lint(root, options = {}) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) {
    return { errors: await lintPacks(), warnings: [], scope: "packs" }
  }
  const { errors, warnings } = await lintProject(root, options)
  return { errors, warnings, scope: "project" }
}
