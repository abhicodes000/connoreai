import { get, put } from "@vercel/blob"
import { normalizeEmail } from "../server/email.mjs"

const PATH = "waitlist/mcp.json"

function blobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
}

async function readRows() {
  const result = await get(PATH, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200 || !result.stream) return []
  const parsed = JSON.parse(await new Response(result.stream).text())
  return Array.isArray(parsed) ? parsed : []
}

async function addBlob(email) {
  const rows = await readRows()
  const already = rows.some((row) => row.email === email)
  if (!already) {
    rows.push({ email, product: "mcp", joinedAt: new Date().toISOString() })
    const payload = JSON.stringify(rows)
    await put(PATH, payload, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    })
    try {
      await put("waitlist/mcp.backup.json", payload, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      })
    } catch {
      /* the primary list is already stored */
    }
  }
  return { ok: true, already }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Use POST." })
    return
  }
  let body = req.body
  if (typeof body === "string") {
    try {
      body = JSON.parse(body || "{}")
    } catch {
      body = {}
    }
  }
  const email = normalizeEmail(body?.email)
  if (!email) {
    res.status(400).json({ error: "Enter a valid email." })
    return
  }
  try {
    if (!blobEnabled()) {
      res.status(500).json({ error: "Could not save that email." })
      return
    }
    const result = await addBlob(email)
    res.status(200).json(result)
  } catch {
    res.status(500).json({ error: "Could not save that email." })
  }
}
