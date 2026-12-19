import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { commitWrite } from "../lib/mutate.js"

export const HOOK_COMMAND = "connore hook"

export function mergeHookSettings(settings) {
  const hooks = settings.hooks && typeof settings.hooks === "object" && !Array.isArray(settings.hooks) ? settings.hooks : {}
  const session = Array.isArray(hooks.SessionStart) ? hooks.SessionStart : []
  const present = session.some((group) => Array.isArray(group?.hooks) && group.hooks.some((hook) => hook?.command === HOOK_COMMAND))
  if (present) return { changed: false, settings }
  return {
    changed: true,
    settings: {
      ...settings,
      hooks: {
        ...hooks,
        SessionStart: [...session, { hooks: [{ type: "command", command: HOOK_COMMAND }] }],
      },
    },
  }
}

export async function installHook(root, report) {
  const file = join(root, ".claude", "settings.json")
  const current = await readOptional(file)
  let json = {}
  if (current) {
    try {
      json = JSON.parse(current.toString("utf8"))
    } catch {
      throw new Error(".claude/settings.json is not valid JSON, so it was left untouched.")
    }
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      throw new Error(".claude/settings.json must be a JSON object.")
    }
  }
  const merged = mergeHookSettings(json)
  const display = ".claude/settings.json"
  if (!merged.changed) {
    report.add("skipped", display)
    return
  }
  await commitWrite(file, `${JSON.stringify(merged.settings, null, 2)}\n`, report, display)
}

export async function printIndex(root, stdout) {
  const data = await readOptional(join(root, ".ctx", "INDEX.md"))
  let text = data ? data.toString("utf8") : ""
  const { readConfig } = await import("../lib/config.js")
  const config = (await readConfig(root)).config
  if (config) {
    const { changedFiles } = await import("../lib/gitlog.js")
    const { lessonBlock, listAccepted, selectLessons } = await import("../lib/lessons.js")
    const { planHookText } = await import("../lib/plan.js")
    const planFile = await readOptional(join(root, ".ctx", "mine", "plan.md"))
    const planText = planFile ? planHookText(planFile.toString("utf8"), config.lessonBudget) : ""
    const planTokens = Math.ceil(planText.length / 4)
    const chosen = selectLessons(await listAccepted(root), await changedFiles(root), {
      limit: config.lessonLimit,
      budget: Math.max(0, config.lessonBudget - planTokens),
    })
    text += lessonBlock(chosen)
    text += planText
  }
  if (text) stdout.write(text)
}
