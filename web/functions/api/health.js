export function onRequest(context) {
  const method = context.request.method
  if (method !== "GET" && method !== "HEAD") {
    return Response.json({ error: "Use GET." }, { status: 405 })
  }
  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } })
}
