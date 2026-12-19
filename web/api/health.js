export default function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.status(405).json({ error: "Use GET." })
    return
  }
  res.setHeader("cache-control", "no-store")
  res.status(200).json({ ok: true })
}
