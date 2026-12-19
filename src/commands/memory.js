import { MEMORIES, appendMemory } from "../lib/memory.js"
import { rebuildIndex } from "../lib/index.js"

export async function memory(root, args, report, stdout, flags) {
  if (!args.length) {
    const lines = MEMORIES.map((item) => `${item.id}\t.ctx/memory/${item.file}\t${item.description}`)
    if (flags.json) stdout.write(`${JSON.stringify({ ok: true, memories: MEMORIES })}\n`)
    else stdout.write(`${lines.join("\n")}\n`)
    return
  }
  const [id, ...rest] = args
  await appendMemory(root, id, rest.join(" "), report)
  await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
}
