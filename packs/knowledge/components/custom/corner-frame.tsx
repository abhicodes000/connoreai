import Link from "next/link"
import { cn } from "cn"

const frame =
  "pointer-events-none absolute inset-0 before:absolute before:top-0 before:left-0 before:h-2 before:w-2 before:border-t before:border-l after:absolute after:top-0 after:right-0 after:h-2 after:w-2 after:border-t after:border-r [[data-corners]::before]:border-white [[data-corners]::after]:border-white"

function CornerOverlay({ className }: { className?: string }) {
  return (
    <span aria-hidden data-corners className={cn("pointer-events-none absolute inset-0", className)}>
      <span className="absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-current" />
      <span className="absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-current" />
      <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-current" />
      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r border-current" />
    </span>
  )
}

export function CornerButton({
  href,
  children,
  className,
  glow = false,
  variant = "outline",
}: {
  href: string
  children: React.ReactNode
  className?: string
  glow?: boolean
  variant?: "outline" | "ghost"
}) {
  return (
    <Link
      href={href}
      className={cn(
        "corner-btn relative inline-flex h-11 items-center justify-center px-5 text-sm font-medium text-white transition-[color,background-color,box-shadow,transform] duration-300",
        variant === "outline" && "bg-black",
        variant === "ghost" && "bg-transparent",
        glow && "corner-btn-glow",
        className,
      )}
    >
      <CornerOverlay className="text-white/85" />
      <span className="relative z-10">{children}</span>
    </Link>
  )
}

export { CornerOverlay, frame }
