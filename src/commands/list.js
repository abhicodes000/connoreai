import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { collectEntries } from "../lib/index.js"

export async function list(root, stdout) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  for (const entry of await collectEntries(root)) {
    stdout.write(`${entry.type}\t${entry.path}\t${entry.description}\n`)
  }
}
