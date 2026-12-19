import { saveGraph } from "../lib/graph.js"
import { RELATIONSHIP_TYPES } from "../lib/graph.js"

export async function graph(root, flags, stdout, report) {
  const { nodes, edges, broken, unconnected } = await saveGraph(root, report, {
    includeDrafts: flags.includeDrafts,
  })

  const typedEdges = edges.filter((edge) => RELATIONSHIP_TYPES.has(edge.kind))

  if (flags.json) {
    stdout.write(
      `${JSON.stringify({
        ok: broken.length === 0,
        entries: nodes.length,
        edges: edges.length,
        typed_edges: typedEdges.length,
        broken,
        unconnected,
      })}\n`
    )
    return broken.length ? 1 : 0
  }

  stdout.write(`${nodes.length} entries, ${edges.length} relationships`)
  if (typedEdges.length) stdout.write(` (${typedEdges.length} typed)`)
  stdout.write("\n")

  if (broken.length) {
    stdout.write(`\nBroken references (${broken.length}):\n`)
    for (const problem of broken) stdout.write(`  ${problem}\n`)
  }
  if (unconnected.length) {
    stdout.write(`\nNot linked to anything (${unconnected.length}):\n`)
    for (const path of unconnected) stdout.write(`  ${path}\n`)
  }
  if (!broken.length && !unconnected.length) {
    stdout.write("Every entry is connected and every reference resolves.\n")
  }
  return broken.length ? 1 : 0
}
