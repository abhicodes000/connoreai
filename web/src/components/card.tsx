import type { PointerEvent, ReactNode } from "react"

export function Card({ children }: { children: ReactNode }) {
  function onMove(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`)
  }

  return (
    <article className="card" onPointerMove={onMove}>
      {children}
    </article>
  )
}
