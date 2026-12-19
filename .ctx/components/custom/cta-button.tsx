import { CornerButton } from "./corner-frame"
import { cn } from "cn"

export function GetStarted({ className, label = "Start free" }: { className?: string; label?: string }) {
  return (
    <CornerButton href="/signup" className={cn(className)} glow>
      {label}
    </CornerButton>
  )
}
