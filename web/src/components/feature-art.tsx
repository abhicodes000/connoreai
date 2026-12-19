function project(x: number, y: number, z: number) {
  return [78 + x * 36 - y * 14, 52 + y * 30 + x * 5 - z * 20] as const
}

const CELLS: [number, number, number][] = []
for (let y = 0; y < 5; y++) {
  for (let x = 0; x < 6; x++) {
    if ((x + y * 2) % 5 === 0) continue
    CELLS.push([x, y, (x + y) % 3 === 0 ? 1 : 0])
  }
}

const LINKS = CELLS.flatMap((cell, index) =>
  CELLS.slice(index + 1)
    .filter(([x, y]) => (x === cell[0] && Math.abs(y - cell[1]) === 1) || (y === cell[1] && x - cell[0] === 1))
    .map((other) => [cell, other] as const),
)

function hotLink(a: [number, number, number], b: [number, number, number]) {
  return (a[0] === 3 && a[1] === 2) || (b[0] === 3 && b[1] === 2)
}

export function IndexField() {
  return (
    <svg viewBox="0 0 340 260" aria-hidden="true">
      <g className="feat-float">
        {LINKS.map(([a, b], index) => {
          const [x1, y1] = project(...a)
          const [x2, y2] = project(...b)
          const hot = hotLink(a, b)
          return (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className={hot ? "feat-run" : undefined}
            />
          )
        })}
        {CELLS.map(([x, y, z]) => {
          const [px, py] = project(x, y, z)
          const hot = x === 3 && y === 2
          return <circle key={`${x}-${y}`} cx={px} cy={py} r={hot ? 5.5 : 3.1} className={hot ? "is-hot" : undefined} />
        })}
      </g>
    </svg>
  )
}

export function LocalBox() {
  return (
    <svg viewBox="0 0 280 180" aria-hidden="true">
      <g className="feat-float">
        <polygon className="feat-top" points="54,58 140,28 226,58 140,88" />
        <polygon className="feat-side" points="54,58 140,88 140,148 54,118" />
        <polygon className="feat-face" points="140,88 226,58 226,118 140,148" />
        <polygon className="feat-screen" points="156,96 206,76 206,108 156,128" />
        <path d="M166 104h28M166 112h18" />
      </g>
    </svg>
  )
}

export function OpenSheets() {
  return (
    <svg viewBox="0 0 280 180" aria-hidden="true">
      <g className="feat-float">
        <g transform="translate(18 28) rotate(-8 70 36)">
          <rect className="feat-face" width="148" height="72" rx="6" />
          <text x="14" y="28">INDEX</text>
          <path d="M14 42h78M14 54h48" />
        </g>
        <g transform="translate(78 18) rotate(7 70 36)">
          <rect className="feat-face" width="148" height="72" rx="6" />
          <text x="14" y="28">START</text>
          <path d="M14 42h70M14 54h40" />
        </g>
        <g transform="translate(46 78) rotate(-3 80 28)">
          <rect className="feat-hot" width="168" height="58" rx="6" />
          <text x="14" y="34">one row</text>
        </g>
      </g>
    </svg>
  )
}

export function LibraryLink() {
  return (
    <svg viewBox="0 0 280 120" aria-hidden="true">
      <g className="feat-float">
        <line x1="58" y1="46" x2="128" y2="46" />
        <line x1="152" y1="46" x2="214" y2="46" className="feat-run" />
        <circle cx="46" cy="46" r="6" />
        <circle cx="140" cy="46" r="5" />
        <circle className="is-hot" cx="228" cy="46" r="7" />
        <text x="46" y="78" textAnchor="middle">library</text>
        <text x="140" y="78" textAnchor="middle">index</text>
        <text x="228" y="78" textAnchor="middle">yours</text>
      </g>
    </svg>
  )
}

export function PlanMarks() {
  return (
    <svg viewBox="0 0 220 140" aria-hidden="true">
      <g className="feat-float">
        <rect className="feat-face" x="28" y="18" width="52" height="104" rx="6" />
        <path d="M40 40h28M40 54h20" />
        <rect className="feat-hot" x="84" y="18" width="52" height="104" rx="6" />
        <path d="M96 40h28M96 54h18" />
        <rect className="feat-face" x="140" y="18" width="52" height="104" rx="6" />
        <path d="M152 40h28M152 54h16" />
      </g>
    </svg>
  )
}
