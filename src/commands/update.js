import { join } from "node:path"
import { readConfig } from "../lib/config.js"
import { readOptional } from "../lib/fs-safe.js"
import { rebuildIndex } from "../lib/index.js"
import { packDir } from "../lib/packs.js"
import { patchTools } from "../lib/pointers.js"
import { syncTree } from "../lib/sync.js"

export async function update(root, flags, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const { config } = await readConfig(root)
  const source = await packDir(flags.pack || config?.pack || "frontend")
  await syncTree(source, join(root, ".ctx", "library"), root, {
    overwrite: true,
    report,
    includeDrafts: flags.includeDrafts,
  })
  if (config?.tools?.length) await patchTools(root, config.tools, report)
  await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
}
