import type { PointerEvent } from "react"

function tilt(event: PointerEvent<HTMLDivElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width - 0.5
  const y = (event.clientY - box.top) / box.height - 0.5
  event.currentTarget.style.setProperty("--sx", x.toFixed(3))
  event.currentTarget.style.setProperty("--sy", y.toFixed(3))
}

function rest(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.setProperty("--sx", "0")
  event.currentTarget.style.setProperty("--sy", "0")
}

function Sheet({ y, hot }: { y: number; hot?: boolean }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <polygon className={hot ? "sk-face sk-hot" : "sk-face"} points="48,40 220,22 272,70 100,88" />
      <polygon className="sk-side" points="100,88 272,70 272,82 100,100" />
      {hot && <path d="M108 58h96M108 70h54" />}
    </g>
  )
}

function Phase({ x, hot }: { x: number; hot?: boolean }) {
  return (
    <g transform={`translate(${x} 44)`}>
      <rect className={hot ? "sk-face sk-hot" : "sk-face"} width="76" height="100" />
      <rect x="16" y="22" width="18" height="18" fill={hot ? "var(--accent)" : "none"} stroke={hot ? "var(--accent)" : "currentColor"} />
      <path d="M16 62h44M16 76h28" />
    </g>
  )
}

export function LayerSketch({ variant }: { variant: "stack" | "rows" | "note" | "steps" | "bars" | "folder" }) {
  return (
    <div className="sketch" onPointerMove={tilt} onPointerLeave={rest} aria-hidden="true">
      <svg viewBox="0 0 320 188">
        {variant === "stack" && (
          <g className="sk-float">
            <Sheet y={0} />
            <Sheet y={28} />
            <Sheet y={56} hot />
          </g>
        )}
        {variant === "rows" && (
          <g className="sk-shift">
            <polygon className="sk-top" points="48,26 236,26 260,44 72,44" />
            <polygon className="sk-side" points="236,26 260,44 260,164 236,146" />
            <rect className="sk-face" x="48" y="26" width="188" height="120" />
            {[0, 1, 2, 3].map((index) => (
              <g key={index} transform={`translate(64 ${44 + index * 24})`}>
                <rect className={index === 1 ? "sk-face sk-hot" : "sk-face"} width="156" height="18" />
                <circle cx="11" cy="9" r="2.6" fill={index === 1 ? "var(--accent)" : "currentColor"} />
                <path d={`M22 9h${index === 1 ? 78 : 56}`} />
              </g>
            ))}
          </g>
        )}
        {variant === "note" && (
          <g className="sk-float">
            <rect className="sk-side" x="42" y="28" width="156" height="116" />
            <rect className="sk-face" x="90" y="46" width="184" height="116" />
            <rect x="106" y="62" width="152" height="52" fill="var(--accent)" />
            <path d="M106 130h116M106 144h72" />
          </g>
        )}
        {variant === "steps" && (
          <g className="sk-shift">
            <Phase x="22" />
            <Phase x="122" hot />
            <Phase x="222" />
            <path className="sk-hot" d="M98 94h24M198 94h24" />
          </g>
        )}
        {variant === "bars" && (
          <g className="sk-float">
            <rect className="sk-face" x="36" y="28" width="108" height="136" />
            <path d="M52 48h76M52 64h64M52 80h76M52 96h52M52 112h70M52 128h44M52 144h60" />
            <rect className="sk-face sk-hot" x="176" y="62" width="112" height="78" />
            <rect className="sk-dot" x="192" y="78" width="18" height="18" fill="var(--accent)" />
            <path d="M220 86h48M192 112h72M192 126h48" />
          </g>
        )}
        {variant === "folder" && (
          <g className="sk-float">
            <rect className="sk-side" x="132" y="48" width="78" height="56" />
            <polygon className="sk-face" points="44,70 116,70 136,94 248,94 248,156 44,156" />
            <polygon className="sk-side" points="248,94 266,108 266,170 248,156" />
            <rect className="sk-dot" x="68" y="114" width="24" height="24" fill="var(--accent)" />
            <path d="M106 126h96" />
          </g>
        )}
      </svg>
    </div>
  )
}
