const NAMES = new Set(["install", "waitlist"])
const KEY = "metrics:events"

export async function onRequestPost(context) {
  let body = {}
  try {
    body = await context.request.json()
  } catch {
    body = {}
  }
  if (!NAMES.has(body?.name)) return Response.json({ error: "Unknown event." }, { status: 400 })
  const store = context.env.WAITLIST
  if (!store) return Response.json({ ok: true, stored: false })
  try {
    const parsed = JSON.parse((await store.get(KEY)) || "{}")
    const counts = { install: 0, waitlist: 0, ...(parsed && typeof parsed === "object" ? parsed : {}) }
    counts[body.name] = Number(counts[body.name] || 0) + 1
    await store.put(KEY, JSON.stringify(counts))
    return Response.json({ ok: true, stored: true })
  } catch {
    return Response.json({ ok: true, stored: false })
  }
}
