import { get, put } from "@vercel/blob"

const PATH = "metrics/events.json"
const NAMES = new Set(["install", "waitlist"])

function blobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
}

function bodyOf(req) {
  let body = req.body
  if (typeof body === "string") {
    try {
      body = JSON.parse(body || "{}")
    } catch {
      body = {}
    }
  }
  return body || {}
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Use POST." })
    return
  }
  const name = bodyOf(req).name
  if (!NAMES.has(name)) {
    res.status(400).json({ error: "Unknown event." })
    return
  }
  if (!blobEnabled()) {
    res.status(200).json({ ok: true, stored: false })
    return
  }
  try {
    const result = await get(PATH, { access: "private", useCache: false })
    let counts = { install: 0, waitlist: 0 }
    if (result && result.statusCode === 200 && result.stream) {
      const parsed = JSON.parse(await new Response(result.stream).text())
      if (parsed && typeof parsed === "object") counts = { ...counts, ...parsed }
    }
    counts[name] = Number(counts[name] || 0) + 1
    await put(PATH, JSON.stringify(counts), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    })
    res.status(200).json({ ok: true, stored: true })
  } catch {
    res.status(200).json({ ok: true, stored: false })
  }
}
