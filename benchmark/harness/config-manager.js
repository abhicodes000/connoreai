// Configuration manager for benchmark experiments

export const CONFIGURATIONS = {
  "A-plain": {
    id: "A-plain",
    name: "Plain project",
    description: "Agent receives repository without Connore or structured context",
    contextPreparation: "none",
    connoreEnabled: false,
    lifecycleEnabled: false,
  },
  "B-structured": {
    id: "B-structured",
    name: "Structured context (ICM-inspired)",
    description: "Agent receives manually prepared structured workspace",
    contextPreparation: "manual-icm",
    connoreEnabled: false,
    lifecycleEnabled: false,
  },
  "C-connore": {
    id: "C-connore",
    name: "Current Connore",
    description: "Agent receives repository with Connore generated .ctx/ architecture",
    contextPreparation: "connore-init",
    connoreEnabled: true,
    lifecycleEnabled: false,
  },
  "D-connore-lifecycle": {
    id: "D-connore-lifecycle",
    name: "Connore with full lifecycle",
    description: "Agent uses Connore architecture, retrieval, provenance, freshness, lifecycle",
    contextPreparation: "connore-full",
    connoreEnabled: true,
    lifecycleEnabled: true,
  },
}

export const PROJECTS = {
  "nextjs-react": { id: "nextjs-react", name: "Next.js / React application", type: "frontend" },
  "nodejs-backend": { id: "nodejs-backend", name: "Node.js backend", type: "backend" },
  "python-app": { id: "python-app", name: "Python application", type: "backend" },
}

export const TASKS = {
  "add-frontend-component": { id: "add-frontend-component", name: "Add a new frontend component following existing conventions", category: "feature" },
  "add-api-endpoint": { id: "add-api-endpoint", name: "Add an API endpoint following existing backend architecture", category: "feature" },
  "fix-multi-file-bug": { id: "fix-multi-file-bug", name: "Fix a bug involving multiple related files", category: "bugfix" },
  "modify-feature": { id: "modify-feature", name: "Modify an existing feature without breaking dependencies", category: "modification" },
  "identify-architectural-decision": { id: "identify-architectural-decision", name: "Identify and explain an architectural decision", category: "analysis" },
  "resume-handoff": { id: "resume-handoff", name: "Resume an unfinished task using a generated handoff", category: "continuation" },
  "switch-model-continue": { id: "switch-model-continue", name: "Switch to a different model and continue the same task", category: "continuation" },
}

export function getConfiguration(id) {
  const config = CONFIGURATIONS[id]
  if (!config) throw new Error(`Unknown configuration: ${id}`)
  return { ...config }
}

export function getProject(id) {
  const project = PROJECTS[id]
  if (!project) throw new Error(`Unknown project: ${id}`)
  return { ...project }
}

export function getTask(id) {
  const task = TASKS[id]
  if (!task) throw new Error(`Unknown task: ${id}`)
  return { ...task }
}

export function getAllConfigurationIds() { return Object.keys(CONFIGURATIONS) }
export function getAllProjectIds() { return Object.keys(PROJECTS) }
export function getAllTaskIds() { return Object.keys(TASKS) }

export function generateExperimentId(configId, projectId, taskId, runNumber = 1) {
  return `${configId}__${projectId}__${taskId}__run${runNumber}`
}