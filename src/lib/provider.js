import { redactSecrets } from "./secrets.js"

export function previewCluster(cluster) {
  return redactSecrets(cluster.rows.map((row) => `${row.kind}: ${row.text}`).join("\n"))
}

export function localLesson(cluster) {
  const rows = cluster.rows
  const first = rows[0]
  const fix = rows.find((row) => row.kind === "fix") || rows.find((row) => row.kind === "decision")
  const failure = rows.find((row) => row.kind === "failure")
  const mistake = redactSecrets(failure?.text || first.text)
  const repair = redactSecrets(fix?.text || first.text)
  const files = [...new Set(rows.flatMap((row) => row.files || []))]
  return {
    title: mistake.slice(0, 72) || "Lesson",
    scope: "project",
    trigger: files[0] ? `when editing ${files[0]}` : "when this mistake shows up again",
    mistake,
    fix: repair,
    evidence: `${rows.length} signals, first ${String(first.at || "").slice(0, 10)}`,
    confidence: rows.length >= 5 ? "high" : "medium",
    source: rows.every((row) => row.source === "git") ? "code-derived" : "agent-inferred",
    files: files.join(", "),
    lastSeen: new Date().toISOString().slice(0, 10),
  }
}
