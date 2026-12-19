import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { normalizeEmail } from "./email.mjs"

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "mcp-waitlist.json")

export { normalizeEmail }

async function readList() {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function addLocal(email) {
  const list = await readList()
  const already = list.some((row) => row.email === email)
  if (!already) {
    list.push({ email, product: "mcp", joinedAt: new Date().toISOString() })
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify(list, null, 2))
  }
  return { ok: true, already }
}
