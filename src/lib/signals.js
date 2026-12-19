import { createHash } from "node:crypto"
import { join } from "node:path"
import { readOptional } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { redactSecrets } from "./secrets.js"

export function signalPath(root) {
  return join(root, ".ctx", ".signals", "log.jsonl")
}

export async function readSignals(root) {
  const raw = await readOptional(signalPath(root))
  if (!raw) return []
  const signals = []
  for (const line of raw.toString("utf8").split(/\r?\n/)) {
    if (!line.trim()) continue
    try {
      signals.push(JSON.parse(line))
    } catch {
      // A torn line is ignored so one bad append does not hide the rest.
    }
  }
  return signals
}

export async function appendSignal(root, signal, report) {
  const file = signalPath(root)
  const current = (await readOptional(file))?.toString("utf8") || ""
  const line = `${JSON.stringify(signal)}\n`
  await commitWrite(file, `${current}${line}`, report, ".ctx/.signals/log.jsonl")
}

export function normalizeText(text) {
  return redactSecrets(String(text || ""))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

export function clusterSignals(signals, minimum = 3) {
  const groups = new Map()
  for (const signal of signals) {
    const key = normalizeText(signal.text)
    if (!key) continue
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(signal)
  }
  return [...groups.entries()]
    .filter(([, rows]) => rows.length >= minimum)
    .map(([key, rows]) => ({
      key,
      id: createHash("sha256").update(key).digest("hex").slice(0, 10),
      rows,
    }))
}
