// Experiment runner for benchmark harness

import { SessionManager } from "./session-manager.js"
import { getConfiguration, getProject, getTask, generateExperimentId, getAllConfigurationIds, getAllProjectIds, getAllTaskIds } from "./config-manager.js"

export class ExperimentRunner {
  constructor(provider, options = {}) {
    this.provider = provider
    this.sessionManager = new SessionManager()
    this.results = []
    this.timeoutMs = options.timeoutMs || 300000
    this.maxRetries = options.maxRetries || 2
  }

  async runExperiment(configId, projectId, taskId, options = {}) {
    const config = getConfiguration(configId)
    const project = getProject(projectId)
    const task = getTask(taskId)
    const runNumber = options.runNumber || 1
    const experimentId = generateExperimentId(configId, projectId, taskId, runNumber)

    const session = await this.sessionManager.createSession(experimentId)
    const startTime = Date.now()

    let result = {
      experimentId,
      config: configId,
      project: projectId,
      task: taskId,
      runNumber,
      sessionId: session.id,
      workDir: session.workDir,
      model: this.provider.getModelId(),
      provider: this.provider.name,
      startedAt: new Date().toISOString(),
      status: "running",
      attempts: 0,
      usage: { inputTokens: 0, outputTokens: 0, cachedTokens: 0 },
      durationMs: 0,
      acceptanceTests: { passed: 0, failed: 0, total: 0 },
      filesRead: [],
      filesModified: [],
      error: null,
      completedAt: null,
    }

    for (let attempt = 1; attempt <= this.maxRetries + 1; attempt++) {
      result.attempts = attempt
      try {
        const execResult = await this._executeWithTimeout(session, config, project, task, options)
        result = { ...result, ...execResult }
        result.status = execResult.error ? "failed" : "completed"
        break
      } catch (error) {
        result.error = error.message
        result.status = "failed"
        if (attempt > this.maxRetries) break
      }
    }

    result.durationMs = Date.now() - startTime
    result.completedAt = new Date().toISOString()

    await this.sessionManager.cleanupSession(session.id).catch(() => {})
    this.results.push(result)
    return result
  }

  async _executeWithTimeout(session, config, project, task, options) {
    return new Promise(async (resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Experiment timed out")), this.timeoutMs)
      try {
        const result = await this._execute(session, config, project, task, options)
        clearTimeout(timer)
        resolve(result)
      } catch (error) {
        clearTimeout(timer)
        reject(error)
      }
    })
  }

  async _execute(session, config, project, task, options) {
    // Provider availability check
    const available = await this.provider.isAvailable()
    if (!available) {
      return {
        error: `Provider ${this.provider.name} is not available`,
        usage: { inputTokens: 0, outputTokens: 0, cachedTokens: 0 },
        filesRead: [],
        filesModified: [],
        acceptanceTests: { passed: 0, failed: 0, total: 0 },
      }
    }

    const prompt = this._buildPrompt(config, project, task, options)
    const execResult = await this.provider.execute(prompt, {
      taskId: task.id,
      configId: config.id,
      projectId: project.id,
      workDir: session.workDir,
    })

    return {
      usage: execResult.usage || { inputTokens: 0, outputTokens: 0, cachedTokens: 0 },
      filesRead: execResult.parsed?.filesRead || [],
      filesModified: execResult.parsed?.filesModified || [],
      acceptanceTests: {
        passed: execResult.parsed?.testsPassed ? 1 : 0,
        failed: execResult.parsed?.testsPassed ? 0 : 1,
        total: 1,
      },
      agentOutput: execResult.content,
      error: execResult.error,
    }
  }

  _buildPrompt(config, project, task, options) {
    return [
      `Configuration: ${config.name}`,
      `Project: ${project.name}`,
      `Task: ${task.name}`,
      `Context preparation: ${config.contextPreparation}`,
      `Connore enabled: ${config.connoreEnabled}`,
      `Lifecycle enabled: ${config.lifecycleEnabled}`,
      options.taskInstructions || "",
    ].filter(Boolean).join("\n")
  }

  async runAll(options = {}) {
    const configIds = options.configurations || getAllConfigurationIds()
    const projectIds = options.projects || getAllProjectIds()
    const taskIds = options.tasks || getAllTaskIds()

    const allResults = []
    for (const configId of configIds) {
      for (const projectId of projectIds) {
        for (const taskId of taskIds) {
          const result = await this.runExperiment(configId, projectId, taskId, options)
          allResults.push(result)
        }
      }
    }
    return allResults
  }

  getResults() { return [...this.results] }
}