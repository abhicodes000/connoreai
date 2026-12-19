import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { collectEntries } from "../lib/index.js"
import { commitWrite } from "../lib/mutate.js"
import { renderRoutes } from "../lib/routes.js"

export async function routes(root, flags, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const entries = await collectEntries(root, { includeDrafts: flags.includeDrafts })
  const text = renderRoutes(entries.map((entry) => entry.path))
  await commitWrite(join(root, ".ctx", "routes.md"), text, report, ".ctx/routes.md")
  return text
}
