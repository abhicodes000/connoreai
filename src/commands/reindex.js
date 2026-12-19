import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { rebuildIndex } from "../lib/index.js"

export async function reindex(root, flags, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
}
