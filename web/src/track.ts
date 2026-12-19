const NAMES = ["install", "waitlist"] as const

export function track(name: (typeof NAMES)[number]) {
  const body = JSON.stringify({ name })
  fetch("/api/event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {})
}
