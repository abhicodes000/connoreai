import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { rebuildIndex } from "../lib/index.js"
import { lessonFile, listProposals, moveProposal } from "../lib/lessons.js"
import { commitWrite } from "../lib/mutate.js"
import { fromRoot } from "../lib/paths.js"

export async function review(root, args, flags, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const [action, id] = args
  if (!action) return { proposals: await listProposals(root) }
  if (!id || !["accept", "reject", "edit"].includes(action)) {
    throw Object.assign(new Error("Usage: connore review [accept|reject|edit <id>]."), { exitCode: 2 })
  }
  if (action === "edit") {
    const proposals = await listProposals(root)
    const lesson = proposals.find((item) => item.id === id)
    if (!lesson) throw new Error(`No proposal "${id}".`)
    const next = {
      ...lesson,
      mistake: flags.mistake || lesson.mistake,
      fix: flags.fix || lesson.fix,
      status: "proposed",
    }
    await commitWrite(lesson.file, lessonFile(next), report, fromRoot(root, lesson.file))
    return { proposals: [next] }
  }
  const lesson = await moveProposal(root, id, action === "accept" ? "accepted" : "rejected", report)
  if (action === "accept") await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
  return { proposals: [lesson] }
}
