import { join } from "node:path"
import { readOptional } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"

export const SCHEMA_VERSION = 1

export const DEFAULT_IGNORE = ["node_modules", ".git", "dist", "build", ".next", "out", "coverage", ".turbo", "vault"]

export function defaultConfig(tools = []) {
  return {
    schemaVersion: SCHEMA_VERSION,
    tools: [...tools],
    pack: "",
    ignore: [...DEFAULT_IGNORE],
    provider: "local",
    lessonBudget: 400,
    lessonLimit: 5,
    outcomes: { mode: "shadow", maxAdjustment: 0.15, minRuns: 3, capture: true },
  }
}

export function configText(config) {
  return `${JSON.stringify(config, null, 2)}\n`
}

export function migrateConfig(input) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {}
  const version = Number.isInteger(source.schemaVersion) ? source.schemaVersion : 0
  if (version > SCHEMA_VERSION) {
    throw new Error(`This folder uses schemaVersion ${version}. Upgrade connore before writing to it.`)
  }
  const next = defaultConfig(Array.isArray(source.tools) ? source.tools.filter((tool) => typeof tool === "string") : [])
  if (typeof source.pack === "string") next.pack = source.pack
  if (Array.isArray(source.ignore) && source.ignore.length) next.ignore = source.ignore.map(String)
  if (typeof source.provider === "string" && source.provider) next.provider = source.provider
  if (Number.isInteger(source.lessonBudget) && source.lessonBudget > 0) next.lessonBudget = source.lessonBudget
  if (Number.isInteger(source.lessonLimit) && source.lessonLimit > 0) next.lessonLimit = source.lessonLimit
  if (source.outcomes && typeof source.outcomes === "object") {
    if (["shadow", "bounded", "off"].includes(source.outcomes.mode)) next.outcomes.mode = source.outcomes.mode
    if (typeof source.outcomes.maxAdjustment === "number" && source.outcomes.maxAdjustment >= 0 && source.outcomes.maxAdjustment <= 0.5) {
      next.outcomes.maxAdjustment = source.outcomes.maxAdjustment
    }
    if (Number.isInteger(source.outcomes.minRuns) && source.outcomes.minRuns > 0) next.outcomes.minRuns = source.outcomes.minRuns
    if (typeof source.outcomes.capture === "boolean") next.outcomes.capture = source.outcomes.capture
  }
  next.schemaVersion = SCHEMA_VERSION
  return next
}

export function configPath(root) {
  return join(root, ".ctx", "config.json")
}

export async function readConfig(root) {
  const file = configPath(root)
  const raw = await readOptional(file)
  if (!raw) return { file, raw: null, parsed: null, config: null }
  let parsed
  try {
    parsed = JSON.parse(raw.toString("utf8"))
  } catch {
    throw new Error(".ctx/config.json is not valid JSON.")
  }
  return { file, raw, parsed, config: migrateConfig(parsed) }
}

export async function ensureConfig(root, report, tools, options = {}) {
  const current = await readConfig(root)
  const config = current.config || defaultConfig(tools || [])
  if (!current.raw || options.replaceTools) config.tools = [...(tools || [])]
  if (options.pack) config.pack = options.pack
  const next = configText(config)
  if (!current.raw || current.raw.toString("utf8") !== next) await commitWrite(current.file, next, report, ".ctx/config.json")
  else report.add("skipped", ".ctx/config.json")
  return config
}
