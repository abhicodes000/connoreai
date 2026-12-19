import { readdir } from "node:fs/promises"
import { join } from "node:path"
import { walkFiles } from "./fs-safe.js"
import { packRoot } from "./paths.js"

export async function listPacks() {
  const root = join(packRoot, "packs")
  const names = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  const packs = []
  for (const name of names) {
    const files = (await walkFiles(join(root, name))).filter((file) => file.endsWith(".md"))
    if (files.length) packs.push({ name, entries: files.length })
  }
  return packs
}

export async function packDir(name) {
  const dir = join(packRoot, "packs", name)
  const files = await walkFiles(dir)
  if (!files.some((file) => file.endsWith(".md"))) throw new Error(`Unknown pack "${name}".`)
  return dir
}
