import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { rebuildIndex } from "../lib/index.js"
import { commitWrite } from "../lib/mutate.js"
import { markTaskDone, parseBlueprint, planView, readBlueprint, renderPlan } from "../lib/plan.js"

function planPath(root) {
  return join(root, ".ctx", "mine", "plan.md")
}

async function requirePlan(root) {
  const file = planPath(root)
  const raw = await readOptional(file)
  if (!raw) throw new Error("No plan. Run connore plan init <blueprint>.")
  return { file, text: raw.toString("utf8") }
}

export async function plan(root, args, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const [sub, ...rest] = args
  if (sub === "init") {
    const name = rest[0]
    const file = planPath(root)
    if (await readOptional(file)) throw new Error("A plan already exists at .ctx/mine/plan.md.")
    const source = await readBlueprint(name)
    const rendered = renderPlan(name, parseBlueprint(source.text))
    if (!parseBlueprint(source.text).phases.length) throw new Error(`Blueprint "${name}" has no phases.`)
    await commitWrite(file, rendered, report, ".ctx/mine/plan.md")
    await rebuildIndex(root, report)
    return planView(rendered)
  }
  const current = await requirePlan(root)
  if (sub === "status" || sub === "next") return planView(current.text)
  if (sub === "done") {
    const updated = markTaskDone(current.text, rest.join(" "))
    await commitWrite(current.file, updated, report, ".ctx/mine/plan.md")
    await rebuildIndex(root, report)
    return planView(updated)
  }
  throw Object.assign(new Error("Usage: connore plan init <blueprint> | status | next | done <task>."), { exitCode: 2 })
}
