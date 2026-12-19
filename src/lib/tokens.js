// A rough, deterministic size estimate so the index can show how much an entry
// costs to load. It is a character count, not a tokenizer: treat it as a
// relative guide, not as an exact number for any model.
export function estimateTokens(text) {
  const normalized = String(text || "").replace(/\r\n/g, "\n").trim()
  if (!normalized) return 0
  return Math.ceil(normalized.length / 4)
}
