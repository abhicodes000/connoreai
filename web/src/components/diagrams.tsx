const mono = "IBM Plex Mono, ui-monospace, monospace"

function Label({
  x,
  y,
  children,
  accent = false,
}: {
  x: number
  y: number
  children: string
  accent?: boolean
}) {
  return (
    <text
      x={x}
      y={y}
      fill={accent ? "var(--accent)" : "currentColor"}
      fontFamily={mono}
      fontSize="11"
      letterSpacing="0.6"
    >
      {children}
    </text>
  )
}

export function EmptySession() {
  const files = [
    [168, 28],
    [214, 46],
    [186, 78],
    [236, 96],
    [170, 124],
    [222, 140],
  ]
  return (
    <svg viewBox="0 0 320 168" aria-hidden="true">
      <rect className="d-march" x="16" y="28" width="112" height="112" rx="2" fill="none" stroke="currentColor" strokeDasharray="3 4" />
      <Label x="28" y="90">session</Label>
      {files.map(([x, y], index) => (
        <g key={`${x}-${y}`} className="d-in" style={{ animationDelay: `${index * 0.12}s` }}>
          <rect x={x} y={y} width="46" height="28" fill="var(--card)" stroke="currentColor" />
          <path d={`M${x + 8} ${y + 12}h30M${x + 8} ${y + 19}h18`} stroke="var(--muted)" />
        </g>
      ))}
      <circle className="d-pulse" cx="292" cy="36" r="3.5" fill="var(--accent)" />
    </svg>
  )
}

export function IndexRows() {
  const rows = ["design/tokens.md", "workflow/build.md", "backend/api.md", "auth.md", "plan.md"]
  return (
    <svg viewBox="0 0 320 176" aria-hidden="true">
      <Label x="12" y="20">INDEX.md</Label>
      {rows.map((row, index) => {
        const y = 36 + index * 26
        const open = index === 2
        return (
          <g key={row}>
            {open && <rect x="8" y={y - 4} width="304" height="24" fill="var(--accent)" opacity="0.14" />}
            <circle cx="22" cy={y + 8} r="3" fill={open ? "var(--accent)" : "currentColor"} />
            <Label x="36" y={y + 12} accent={open}>{row}</Label>
            {open && <Label x="248" y={y + 12} accent>open</Label>}
          </g>
        )
      })}
    </svg>
  )
}

export function GuideStack() {
  return (
    <svg viewBox="0 0 320 176" aria-hidden="true">
      <rect className="d-in" x="78" y="18" width="176" height="108" fill="var(--card)" stroke="var(--muted)" />
      <rect className="d-in" style={{ animationDelay: "0.15s" }} x="58" y="34" width="176" height="108" fill="var(--card)" stroke="currentColor" />
      <g className="d-in" style={{ animationDelay: "0.3s" }}>
        <rect x="38" y="50" width="176" height="108" fill="var(--card)" stroke="currentColor" />
        <Label x="52" y="78">architecture</Label>
        <Label x="52" y="100">workflow</Label>
        <Label x="52" y="122" accent>rules</Label>
      </g>
      <path className="d-draw" style={{ animationDelay: "0.45s" }} pathLength={1} d="M38 50h176" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  )
}

export function MineShelf() {
  return (
    <svg viewBox="0 0 520 150" aria-hidden="true">
      <g className="d-in">
        <rect x="16" y="16" width="140" height="96" fill="var(--card)" stroke="currentColor" />
        <path d="M32 40h108M32 54h92M32 68h100M32 82h70" stroke="var(--muted)" />
        <Label x="16" y="136">reference</Label>
      </g>
      <g className="d-in" style={{ animationDelay: "0.16s" }}>
        <rect x="190" y="16" width="140" height="96" fill="var(--card)" stroke="currentColor" />
        {Array.from({ length: 24 }, (_, i) => (
          <circle
            key={i}
            cx={208 + (i % 6) * 20}
            cy={36 + Math.floor(i / 6) * 18}
            r="2"
            fill="currentColor"
          />
        ))}
        <Label x="190" y="136">screenshot</Label>
      </g>
      <g className="d-in" style={{ animationDelay: "0.32s" }}>
        <rect x="364" y="16" width="140" height="96" fill="var(--card)" stroke="currentColor" />
        <path className="d-pulse" d="M364 16h28v28" fill="var(--accent)" opacity="0.2" stroke="var(--accent)" />
        <Label x="380" y="68">schema</Label>
        <Label x="380" y="88" accent>kept</Label>
        <Label x="364" y="136">decision</Label>
      </g>
    </svg>
  )
}

export function DirectionSteps() {
  const steps = ["ask", "plan", "build"]
  return (
    <svg viewBox="0 0 280 120" aria-hidden="true">
      {steps.map((step, index) => {
        const x = 24 + index * 88
        const on = index === 1
        return (
          <g key={step} className="d-in" style={{ animationDelay: `${index * 0.18}s` }}>
            <rect x={x} y="28" width="72" height="44" fill="var(--card)" stroke={on ? "var(--accent)" : "currentColor"} />
            <Label x={x + 8} y="54" accent={on}>{step}</Label>
            {index < steps.length - 1 && (
              <path className="d-draw" style={{ animationDelay: `${0.2 + index * 0.18}s` }} pathLength={1} d={`M${x + 72} 50h16`} stroke="currentColor" />
            )}
          </g>
        )
      })}
    </svg>
  )
}

export function SessionCarry() {
  return (
    <svg viewBox="0 0 280 120" aria-hidden="true">
      <rect x="16" y="36" width="88" height="48" fill="var(--card)" stroke="currentColor" />
      <Label x="28" y="64">session</Label>
      <path className="d-draw" pathLength={1} d="M104 60h48" stroke="currentColor" />
      <path className="d-draw" style={{ animationDelay: "0.35s" }} pathLength={1} d="M144 54l8 6-8 6" fill="none" stroke="currentColor" />
      <g className="d-in" style={{ animationDelay: "0.55s" }}>
        <rect x="160" y="36" width="104" height="48" fill="var(--card)" stroke="var(--accent)" />
        <Label x="176" y="64" accent>plan.md</Label>
      </g>
    </svg>
  )
}

export function GuardCheck() {
  return (
    <svg viewBox="0 0 280 120" aria-hidden="true">
      <rect x="20" y="36" width="72" height="44" fill="var(--card)" stroke="currentColor" />
      <Label x="40" y="62">file</Label>
      <path className="d-draw" pathLength={1} d="M92 58h28" stroke="currentColor" />
      <g className="d-in" style={{ animationDelay: "0.35s" }}>
        <rect x="120" y="36" width="72" height="44" fill="var(--card)" stroke="var(--accent)" />
        <Label x="136" y="62" accent>check</Label>
      </g>
      <path className="d-draw" style={{ animationDelay: "0.7s" }} pathLength={1} d="M156 80v16h-96" fill="none" stroke="currentColor" />
      <Label x="28" y="110">undo</Label>
    </svg>
  )
}

export function McpFlow() {
  const sources = [
    { y: 58, name: "index" },
    { y: 118, name: "yours" },
    { y: 178, name: "decisions" },
  ]
  return (
    <svg viewBox="0 0 760 250" aria-hidden="true">
      <Label x="28" y="34">THE LAYER</Label>
      {sources.map((item, index) => (
        <g key={item.name} className="d-in" style={{ animationDelay: `${index * 0.12}s` }}>
          <rect x="28" y={item.y} width="132" height="44" fill="var(--card)" stroke="currentColor" />
          <Label x="44" y={item.y + 27}>{item.name}</Label>
          <path className="d-draw" style={{ animationDelay: `${0.2 + index * 0.12}s` }} pathLength={1} d={`M160 ${item.y + 22}H214`} fill="none" stroke="currentColor" />
        </g>
      ))}
      <rect className="d-march" x="214" y="46" width="250" height="176" fill="var(--card)" stroke="currentColor" strokeDasharray="3 4" />
      <Label x="230" y="72">CONNORE</Label>
      <rect x="238" y="88" width="202" height="48" fill="none" stroke="var(--accent)" strokeDasharray="3 3" />
      <Label x="304" y="117" accent>one row</Label>
      <rect className="d-in" style={{ animationDelay: "0.45s" }} x="238" y="156" width="32" height="32" fill="var(--accent)" />
      <Label x="282" y="176">.ctx</Label>
      <path className="d-draw" style={{ animationDelay: "0.6s" }} pathLength={1} d="M464 134H528" fill="none" stroke="currentColor" />
      <Label x="528" y="34">THE AGENT</Label>
      <g className="d-in" style={{ animationDelay: "0.7s" }}>
        <rect x="528" y="92" width="204" height="72" fill="var(--card)" stroke="currentColor" />
        <Label x="544" y="134">context</Label>
      </g>
      <Label x="528" y="192">claude · cursor · codex</Label>
    </svg>
  )
}

export function PointerBus() {
  const files = ["CLAUDE.md", "AGENTS.md", "Cursor rules", "Gemini"]
  return (
    <svg viewBox="0 0 640 132" aria-hidden="true">
      {files.map((file, index) => {
        const x = 48 + index * 110
        return (
          <g key={file}>
            <Label x={x - 28} y="22">{file}</Label>
            <path className="d-draw" style={{ animationDelay: `${index * 0.12}s` }} pathLength={1} d={`M${x} 32v28`} stroke="currentColor" />
          </g>
        )
      })}
      <path className="d-draw" style={{ animationDelay: "0.4s" }} pathLength={1} d="M48 60h330" stroke="currentColor" />
      <path className="d-draw" style={{ animationDelay: "0.7s" }} pathLength={1} d="M213 60v22" stroke="currentColor" />
      <g className="d-in" style={{ animationDelay: "0.9s" }}>
        <rect x="168" y="82" width="90" height="32" fill="var(--card)" stroke="var(--accent)" />
        <Label x="188" y="102" accent>INDEX</Label>
      </g>
    </svg>
  )
}
