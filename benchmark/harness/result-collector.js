// Result collector for benchmark harness

import { writeFile, readFile, mkdir } from "node:fs/promises"
import { join } from "node:path"

export class ResultCollector {
  constructor(outputDir) {
    this.outputDir = outputDir
    this.results = []
  }

  addResult(result) {
    // Prevent duplicates
    const existing = this.results.find((r) => r.experimentId === result.experimentId)
    if (existing) {
      // Update instead of duplicate
      const idx = this.results.indexOf(existing)
      this.results[idx] = { ...existing, ...result, updatedAt: new Date().toISOString() }
    } else {
      this.results.push({ ...result, recordedAt: new Date().toISOString() })
    }
  }

  getResults() {
    return [...this.results]
  }

  getResult(experimentId) {
    return this.results.find((r) => r.experimentId === experimentId) || null
  }

  getResultsByConfig(configId) {
    return this.results.filter((r) => r.config === configId)
  }

  getResultsByProject(projectId) {
    return this.results.filter((r) => r.project === projectId)
  }

  getResultsByTask(taskId) {
    return this.results.filter((r) => r.task === taskId)
  }

  async save() {
    await mkdir(this.outputDir, { recursive: true })
    const data = {
      metadata: {
        version: "1.0",
        generatedAt: new Date().toISOString(),
        totalRuns: this.results.length,
      },
      runs: this.results,
    }
    await writeFile(join(this.outputDir, "benchmark-runs.json"), JSON.stringify(data, null, 2))
  }

  async load() {
    try {
      const raw = await readFile(join(this.outputDir, "benchmark-runs.json"), "utf8")
      const data = JSON.parse(raw)
      this.results = data.runs || []
    } catch {
      this.results = []
    }
  }

  getSummary() {
    const total = this.results.length
    const completed = this.results.filter((r) => r.status === "completed").length
    const failed = this.results.filter((r) => r.status === "failed").length
    const byConfig = {}
    for (const r of this.results) {
      if (!byConfig[r.config]) byConfig[r.config] = { total: 0, completed: 0, failed: 0 }
      byConfig[r.config].total++
      if (r.status === "completed") byConfig[r.config].completed++
      if (r.status === "failed") byConfig[r.config].failed++
    }
    return { total, completed, failed, byConfig }
  }
}