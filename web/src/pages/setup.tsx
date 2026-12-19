import { CopyBlock } from "@/components/copy-block"
import { BlurFade } from "@/components/ui/blur-fade"
import { HARNESSES, POINTER, promptFor } from "@/harnesses"
import { usePageMeta } from "@/use-page-meta"

const COMMANDS = [
  {
    name: "init",
    text: "Write the folder map and skill notes, then copy the curated library and patch the pointers.",
    command: "npx connore install --tools all\nnpx connore init",
    prompt: `Set up connore in this repo.\n\nRun npx connore install\nRun npx connore init\n\n${POINTER}`,
  },
  {
    name: "add",
    text: "Copy a file into yours. Images and code get a markdown twin. A file that looks like a secret is refused.",
    command: "npx connore add shot.png",
    prompt: `Add shot.png to the context layer in this repo.\n\nRun npx connore add shot.png`,
  },
  {
    name: "update",
    text: "Refresh the shipped library. Your own entries are not walked.",
    command: "npx connore update",
    prompt: `Refresh the connore library in this repo. Leave my own entries alone.\n\nRun npx connore update`,
  },
  {
    name: "search",
    text: "Find entries in the index from the terminal.",
    command: 'npx connore search "billing"',
    prompt: `Search the connore index in this repo for billing.\n\nRun npx connore search "billing"`,
  },
  {
    name: "plan",
    text: "Start from a blueprint, then check status, the next step, or mark a task done.",
    command: `npx connore plan init saas-app
npx connore plan status
npx connore plan next
npx connore plan done "name the product"`,
    prompt: `Start a connore plan from the saas-app blueprint in this repo.\n\nRun npx connore plan init saas-app\nThen check status with npx connore plan status`,
  },
  {
    name: "log",
    text: "Record a decision, a fix, or a failure so the next session can open it.",
    command: 'npx connore log decision "Use the local index."',
    prompt: `Record this decision in the connore layer: Use the local index.\n\nRun npx connore log decision "Use the local index."`,
  },
  {
    name: "undo",
    text: "Reverse the last run. Every run keeps a backup.",
    command: "npx connore undo",
    prompt: `Undo the last connore run in this repo.\n\nRun npx connore undo`,
  },
  {
    name: "doctor",
    text: "Check the layer, including files that look like secrets.",
    command: "npx connore doctor",
    prompt: `Check the connore layer in this repo, including files that look like secrets.\n\nRun npx connore doctor`,
  },
]

const NAV = [
  { href: "#get-started", label: "Get started" },
  { href: "#install", label: "Install" },
  { href: "#harnesses", label: "Harnesses" },
  { href: "#commands", label: "Commands" },
  { href: "#planning", label: "Planning" },
  { href: "#efficiency", label: "Efficiency" },
  { href: "#local", label: "Local" },
  { href: "#works", label: "Works with" },
]

export function Setup() {
  usePageMeta(
    "Setup · connore",
    "Install connore with one command. Pointers for Claude Code, Cursor, Codex, Copilot, VS Code, Windsurf, Gemini CLI, and Antigravity.",
    "/setup",
  )

  return (
    <div className="wrap docs">
      <aside className="docs-side">
        <p className="docs-label">Get started</p>
        {NAV.map((item) => (
          <a key={item.href} href={item.href}>{item.label}</a>
        ))}
      </aside>

      <BlurFade className="min-w-0" inView>
      <article className="docs-main">
        <p className="kicker">Setup</p>
        <h1 id="get-started">Connect your coding agent.</h1>
        <p className="lede">
          One command writes the instruction file Claude Code, Cursor, Codex, GitHub Copilot, VS Code, Windsurf, Gemini CLI, and Antigravity already read. The context layer stays in the repo.
        </p>
        <CopyBlock label="Command" code={`npx connore install\nnpx connore init`} />
        <CopyBlock label="Prompt" code={`Set up connore in this repo.\n\nRun npx connore install\nRun npx connore init\n\n${POINTER}`} />
        <p>
          Run it inside the project. An empty repo gets <code>CLAUDE.md</code> and <code>AGENTS.md</code>. If a tool is already present, init writes only that tool’s pointer. Pass <code>--tools</code> to choose. A second run changes nothing when the marked block already matches.
        </p>

        <h2 id="install">Install sequence</h2>
        <ol className="docs-steps">
          <li>Open a terminal in the project.</li>
          <li>Run the install. Use one harness, or <code>--tools all</code> for every pointer.</li>
          <li>Commit the context layer with the rest of the repo.</li>
          <li>Paste that harness’s prompt into the agent.</li>
        </ol>
        <CopyBlock label="Command" code={`npx connore install
npx connore init
npx connore init --hooks`} />
        <CopyBlock label="Prompt" code={`Set up connore in this repo.\n\nRun npx connore install\nRun npx connore init\n\nFor Claude Code hooks, run npx connore init --hooks\n\n${POINTER}`} />

        <h2 id="harnesses">Every harness</h2>
        <p>Each tool gets its own pointer. The sentence in the file is the same. Everything else in the project is left alone.</p>
        {HARNESSES.map((tool) => (
          <section key={tool.id} id={tool.id} className="docs-tool">
            <h3>{tool.name}</h3>
            <p className="docs-file"><code>{tool.file}</code></p>
            <p>{tool.note}</p>
            <h4>Install</h4>
            <CopyBlock label="Command" code={tool.command} />
            <h4>Prompt</h4>
            <CopyBlock label="Prompt" code={promptFor(tool.name, tool.command)} />
          </section>
        ))}

        <h2 id="commands">Commands</h2>
        <p>Writes accept <code>--dry-run</code>. <code>--json</code> prints a result object.</p>
        <div className="docs-cmds">
          {COMMANDS.map((item) => (
            <div key={item.name}>
              <h3>{item.name}</h3>
              <p>{item.text}</p>
              <CopyBlock label="Command" code={item.command} />
              <CopyBlock label="Prompt" code={item.prompt} />
            </div>
          ))}
        </div>

        <h2 id="planning">Build the way real products get built.</h2>
        <p>
          Pick a blueprint and connore generates an editable plan: settle the basics, then build in phases, with a check at the end of each. Your agent knows where you are, what’s next and what you decided, every time a session starts.
        </p>
        <p className="docs-aside">Advisory by design. Change the plan, skip steps, use your own judgment.</p>
        <p>Blueprints in the pack: <code>saas-app</code>, <code>internal-tool</code>, <code>ai-app</code>.</p>

        <h2 id="efficiency">Less re-reading. Longer sessions.</h2>
        <p>
          The agent reads a compact index, not your whole repo. It pulls in only the entries relevant to the task. The session hook stays inside <code>lessonBudget</code> in <code>.ctx/config.json</code>, which you can change. Decisions and fixes are logged once and surfaced at the start of the next session, so context carries over instead of being rebuilt.
        </p>

        <h2 id="local">Stored on your machine. Under your control.</h2>
        <p>
          The layer lives in your project as plain files. No account, no cloud sync, no connore server holding your data. Secrets are scanned for before anything is added, a vault keeps raw originals out of the index, and <code>connore undo</code> reverses the last run.
        </p>
        <p className="docs-aside">
          Your coding agent still sends what it reads to its model provider, as it always does. connore keeps your knowledge organised and local, and lets you control what the agent can see.
        </p>

        <h2 id="works">One layer. Every agent.</h2>
        <p>Claude Code · Cursor · Codex · GitHub Copilot · VS Code · Windsurf · Gemini CLI · Antigravity</p>
        <p>connore writes the small instruction file each tool expects and leaves everything else in your project alone.</p>
      </article>
      </BlurFade>

      <aside className="docs-toc">
        <p className="docs-label">On this page</p>
        {NAV.map((item) => (
          <a key={item.href} href={item.href}>{item.label}</a>
        ))}
        {HARNESSES.map((tool) => (
          <a key={tool.id} href={`#${tool.id}`}>{tool.name}</a>
        ))}
      </aside>
    </div>
  )
}
