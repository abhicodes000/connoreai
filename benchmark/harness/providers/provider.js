// Provider adapter interface for benchmark harness.
// Implement this interface to add support for a new model provider.

export class ProviderAdapter {
  constructor(name, config = {}) {
    this.name = name
    this.config = config
  }

  // Returns provider metadata
  getMetadata() {
    return {
      name: this.name,
      type: "unknown",
      supportsStreaming: false,
      supportsTokenCounting: false,
    }
  }

  // Execute a prompt and return response with usage data
  // Returns: { content, usage: { inputTokens, outputTokens, cachedTokens }, durationMs, error }
  async execute(prompt, options = {}) {
    throw new Error("execute() must be implemented by subclass")
  }

  // Check if provider is available (credentials, connectivity)
  async isAvailable() {
    return false
  }

  // Get model identifier
  getModelId() {
    return this.config.model || "unknown"
  }
}

export class MockProvider extends ProviderAdapter {
  constructor(config = {}) {
    super("mock", config)
    this.responses = config.responses || {}
    this.latencyMs = config.latencyMs || 0
    this.tokenUsage = config.tokenUsage || { inputTokens: 100, outputTokens: 50, cachedTokens: 0 }
    this.callCount = 0
    this.available = config.available !== false
  }

  getMetadata() {
    return {
      name: "mock",
      type: "mock",
      supportsStreaming: false,
      supportsTokenCounting: true,
      model: this.config.model || "mock-model-v1",
    }
  }

  async isAvailable() {
    return this.available
  }

  getModelId() {
    return this.config.model || "mock-model-v1"
  }

  async execute(prompt, options = {}) {
    this.callCount++
    if (this.latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.latencyMs))
    }
    const key = options.taskId || "default"
    const response = this.responses[key] || this.responses.default || {
      content: "Mock response for: " + (prompt.substring(0, 50)),
      filesRead: [],
      filesModified: [],
      testsPassed: true,
    }
    return {
      content: typeof response === "string" ? response : JSON.stringify(response),
      parsed: typeof response === "object" ? response : null,
      usage: { ...this.tokenUsage },
      durationMs: this.latencyMs,
      error: null,
      callIndex: this.callCount,
    }
  }
}