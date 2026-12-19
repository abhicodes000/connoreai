import { ViewTransition } from "react"

/** Fades the old page out and lifts the new one in on every route change. Used from template.tsx, which remounts per navigation. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  )
}
