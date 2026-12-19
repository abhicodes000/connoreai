import { readConfig } from "../lib/config.js"
import { listPacks } from "../lib/packs.js"

export async function packs(root, flags, stdout) {
  const available = await listPacks()
  let installed = null
  try {
    const { config } = await readConfig(root)
    installed = config?.pack || null
  } catch {
    installed = null
  }
  if (flags.json) {
    stdout.write(`${JSON.stringify({ ok: true, installed, packs: available })}\n`)
    return
  }
  for (const pack of available) {
    const mark = pack.name === installed ? " (installed)" : ""
    stdout.write(`${pack.name}\t${pack.entries} entries${mark}\n`)
  }
}
