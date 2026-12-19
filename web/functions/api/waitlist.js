function normalizeEmail(value) {
  const email = String(value || "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return ""
  return email
}

const KEY = "waitlist:mcp"

export async function onRequestPost(context) {
  let body = {}
  try {
    body = await context.request.json()
  } catch {
    body = {}
  }
  const email = normalizeEmail(body?.email)
  if (!email) return Response.json({ error: "Enter a valid email." }, { status: 400 })
  const store = context.env.WAITLIST
  if (!store) return Response.json({ error: "Could not save that email." }, { status: 500 })
  try {
    const rows = JSON.parse((await store.get(KEY)) || "[]")
    const list = Array.isArray(rows) ? rows : []
    const already = list.some((row) => row.email === email)
    if (!already) {
      list.push({ email, product: "mcp", joinedAt: new Date().toISOString() })
      const payload = JSON.stringify(list)
      await store.put(KEY, payload)
      try {
        await store.put("waitlist:mcp:backup", payload)
      } catch {
        /* the primary list is already stored */
      }
    }
    return Response.json({ ok: true, already })
  } catch {
    return Response.json({ error: "Could not save that email." }, { status: 500 })
  }
}
