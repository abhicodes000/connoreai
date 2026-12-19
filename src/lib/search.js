export function tokenize(query) {
  return String(query || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 1)
}

export function scoreEntry(entry, terms) {
  if (!terms.length) return 0
  const title = `${entry.title || ""}`.toLowerCase()
  const path = `${entry.path || ""}`.toLowerCase()
  const tags = `${entry.tags || ""} ${entry.description || ""}`.toLowerCase()
  const headings = `${entry.headings || ""}`.toLowerCase()
  const body = `${entry.body || ""}`.toLowerCase()
  let score = 0
  for (const term of terms) {
    if (title.includes(term)) score += 8
    if (path.includes(term)) score += 5
    if (headings.includes(term)) score += 4
    if (tags.includes(term)) score += 3
    let found = 0
    let from = 0
    while (found < 5 && from < body.length) {
      const at = body.indexOf(term, from)
      if (at === -1) break
      found += 1
      from = at + term.length
    }
    score += found
  }
  return score
}

// Outcome adjustment is shadow-first: in shadow mode it is reported on each
// hit but does not change order. In bounded mode it shifts score within a
// precedence tier only (mine tier 0 always outranks library tier 1).
export function rankEntries(entries, query, { adjustments = null, mode = "shadow" } = {}) {
  const terms = tokenize(query)
  return entries
    .map((entry) => {
      const base = scoreEntry(entry, terms)
      const adjustment = adjustments?.get(entry.id || entry.path) || 0
      const score = mode === "bounded" ? base + adjustment * 10 : base
      return { ...entry, score, baseScore: base, outcomeAdjustment: adjustment }
    })
    .filter((entry) => entry.baseScore > 0)
    .sort((a, b) => (mode === "bounded" ? (a.tier ?? 1) - (b.tier ?? 1) : 0) || b.score - a.score || a.path.localeCompare(b.path))
}

// Direct refs and markdown links only. Shared tags connect too much to be useful here.
export function relatedHits(ranked, edges, byPath, limit = 5) {
  const seen = new Set(ranked.map((hit) => hit.path))
  const extra = []
  for (const hit of ranked) {
    for (const edge of edges) {
      if (edge.kind !== "ref" && edge.kind !== "link") continue
      const other = edge.from === hit.path ? edge.to : edge.to === hit.path ? edge.from : ""
      if (!other || seen.has(other)) continue
      seen.add(other)
      const node = byPath.get(other)
      extra.push({
        path: other,
        score: hit.score,
        title: node?.title || "",
        description: "related",
        related: true,
      })
      if (extra.length >= limit) return extra
    }
  }
  return extra
}
