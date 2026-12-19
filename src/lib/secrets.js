const PATTERNS = [
  { name: "aws-access-key", re: /AKIA[0-9A-Z]{16}/g },
  { name: "private-key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { name: "stripe-live", re: /sk_live_[0-9a-zA-Z]{8,}/g },
  { name: "openai", re: /\bsk-[A-Za-z0-9]{20,}/g },
  { name: "github-token", re: /\bghp_[A-Za-z0-9]{20,}/g },
]

export function secretHits(text) {
  const hits = []
  for (const pattern of PATTERNS) {
    pattern.re.lastIndex = 0
    if (pattern.re.test(text)) hits.push(pattern.name)
  }
  return hits
}

export function redactSecrets(text) {
  let next = text
  for (const pattern of PATTERNS) {
    pattern.re.lastIndex = 0
    next = next.replace(pattern.re, "[redacted]")
  }
  return next
}
