# Connore Benchmark Harness

## Overview

A reproducible evaluation harness for executing the Connore intelligence benchmark across independent agent sessions.

## Architecture

```
benchmark/harness/
├── providers/
│   └── provider.js          # Provider adapter interface + MockProvider
├── config-manager.js         # Configuration, project, task definitions
├── session-manager.js        # Isolated session creation and cleanup
├── experiment-runner.js      # Experiment orchestration with timeout/retry
├── result-collector.js       # Result storage with duplicate prevention
├── report-generator.js       # Report generation from results
└── tests/
    └── harness.test.js       # 23 tests for all harness components
```

## Supported Providers

### MockProvider (built-in)
- For unit testing and development
- Configurable responses, latency, token usage, availability

### Adding Real Providers
Implement `ProviderAdapter` interface:
```js
class MyProvider extends ProviderAdapter {
  async isAvailable() { ... }
  async execute(prompt, options) { ... }
  getMetadata() { ... }
  getModelId() { ... }
}
```

## Usage

```js
import { ExperimentRunner } from "./experiment-runner.js"
import { MockProvider } from "./providers/provider.js"
import { ResultCollector } from "./result-collector.js"

const provider = new MockProvider({ model: "gpt-4" })
const runner = new ExperimentRunner(provider, { timeoutMs: 300000 })
const result = await runner.runExperiment("A-plain", "nextjs-react", "add-frontend-component")

const collector = new ResultCollector("./results")
collector.addResult(result)
await collector.save()
```

## Experiment Scheduling

- Single experiment: `runner.runExperiment(config, project, task)`
- Full benchmark: `runner.runAll()`
- Filtered: `runner.runAll({ configurations: ["A-plain"], projects: ["nextjs-react"] })`

## Result Storage

- Raw results: `benchmark-runs.json` (machine-readable)
- Reports: generated via `generateReport(collector)`
- Duplicate prevention: same experimentId updates instead of duplicating

## Reliability Features

- Configurable timeouts (default 5 minutes)
- Retry with explicit attempt tracking (default 2 retries)
- Session isolation with temp directory cleanup
- Failure isolation (failed experiment doesn't corrupt others)
- Checkpointing via ResultCollector save/load

## Actual Execution Requirements

To run real benchmarks, you need:
1. A provider adapter for your chosen model API (OpenAI, Anthropic, etc.)
2. API credentials configured as environment variables
3. Project fixtures for the 3 test projects (Next.js, Node.js, Python)
4. Task instruction files for each of the 7 tasks
5. Acceptance test suites for each task

## Test Results

23/23 harness tests passing. 125 total tests (102 Connore + 23 harness).