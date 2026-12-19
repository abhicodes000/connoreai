// Report generator for benchmark harness

export function generateReport(collector) {
  const results = collector.getResults()
  const summary = collector.getSummary()

  const lines = []
  lines.push("# Benchmark Report")
  lines.push("")
  lines.push(`Generated: ${new Date().toISOString()}`)
  lines.push(`Total experiments: ${summary.total}`)
  lines.push(`Completed: ${summary.completed}`)
  lines.push(`Failed: ${summary.failed}`)
  lines.push("")

  lines.push("## Per-Configuration Summary")
  lines.push("")
  lines.push("| Configuration | Total | Completed | Failed |")
  lines.push("|---------------|-------|-----------|--------|")
  for (const [config, stats] of Object.entries(summary.byConfig)) {
    lines.push(`| ${config} | ${stats.total} | ${stats.completed} | ${stats.failed} |`)
  }
  lines.push("")

  lines.push("## Per-Task Results")
  lines.push("")
  const taskIds = [...new Set(results.map((r) => r.task))]
  for (const taskId of taskIds) {
    const taskResults = results.filter((r) => r.task === taskId)
    lines.push(`### ${taskId}`)
    lines.push("")
    lines.push("| Config | Project | Status | Input Tokens | Output Tokens | Duration (ms) |")
    lines.push("|--------|---------|--------|-------------|--------------|-------------|")
    for (const r of taskResults) {
      lines.push(`| ${r.config} | ${r.project} | ${r.status} | ${r.usage?.inputTokens || 0} | ${r.usage?.outputTokens || 0} | ${r.durationMs} |`)
    }
    lines.push("")
  }

  lines.push("## Missing Measurements")
  lines.push("")
  const missing = results.filter((r) => !r.usage || (r.usage.inputTokens === 0 && r.usage.outputTokens === 0))
  if (missing.length === 0) {
    lines.push("No missing measurements detected.")
  } else {
    for (const r of missing) {
      lines.push(`- ${r.experimentId}: missing token usage`)
    }
  }
  lines.push("")

  lines.push("## Failed Experiments")
  lines.push("")
  const failed = results.filter((r) => r.status === "failed")
  if (failed.length === 0) {
    lines.push("No failed experiments.")
  } else {
    for (const r of failed) {
      lines.push(`- ${r.experimentId}: ${r.error || "unknown error"}`)
    }
  }
  lines.push("")

  return lines.join("\n")
}