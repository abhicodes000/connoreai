import { listAccepted } from "../lib/lessons.js"
import { readSignals } from "../lib/signals.js"

function isoWeek(date) {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = copy.getUTCDay() || 7
  copy.setUTCDate(copy.getUTCDate() + 4 - day)
  const start = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((copy - start) / 86400000 + 1) / 7)
  return `${copy.getUTCFullYear()}-W${String(week).padStart(2, "0")}`
}

export function buildStats(signals, lessons) {
  const weeks = new Map()
  function bump(week, key) {
    if (!week) return
    if (!weeks.has(week)) weeks.set(week, { week, signals: 0, accepted: 0, recurring: 0 })
    weeks.get(week)[key] += 1
  }
  for (const signal of signals) {
    const at = new Date(signal.at)
    if (!Number.isNaN(at.getTime())) bump(isoWeek(at), "signals")
  }
  for (const lesson of lessons) {
    const at = new Date(lesson.lastSeen)
    const week = Number.isNaN(at.getTime()) ? null : isoWeek(at)
    if (lesson.status === "accepted") bump(week, "accepted")
    if (lesson.flagged === "recurring") bump(week, "recurring")
  }
  return { weeks: [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week)) }
}

export async function stats(root) {
  return buildStats(await readSignals(root), await listAccepted(root))
}
