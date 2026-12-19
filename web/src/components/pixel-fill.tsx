import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react"
import { Link, type LinkProps } from "react-router-dom"
import { PX_CELL_MS, pixelOrder } from "@/components/ui/dither-sweep-navbar"

const ORDER = pixelOrder()
const SWEEP = 500 - PX_CELL_MS

export function PixelFill() {
  return (
    <span className="px" aria-hidden="true">
      {ORDER.map((t, i) => (
        <i key={i} style={{ ["--px-d" as string]: `${Math.round(t * SWEEP)}ms` }} />
      ))}
    </span>
  )
}

function Face({ children, arrow }: { children: ReactNode; arrow?: boolean }) {
  return (
    <>
      <PixelFill />
      <span className="btn-label">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      {arrow ? (
        <span className="btn-arrow" aria-hidden="true">
          <span>→</span>
          <span>→</span>
        </span>
      ) : null}
    </>
  )
}

type FaceProps = { children: ReactNode; arrow?: boolean; className?: string }

function classes(className?: string) {
  return ["btn", className].filter(Boolean).join(" ")
}

export function PixelAnchor({ children, arrow, className, ...props }: FaceProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={classes(className)} {...props}>
      <Face arrow={arrow}>{children}</Face>
    </a>
  )
}

export function PixelLink({ children, arrow, className, ...props }: FaceProps & LinkProps) {
  return (
    <Link className={classes(className)} {...props}>
      <Face arrow={arrow}>{children}</Face>
    </Link>
  )
}

export function PixelButton({
  children,
  arrow,
  className,
  type = "button",
  ...props
}: FaceProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes(className)} {...props}>
      <Face arrow={arrow}>{children}</Face>
    </button>
  )
}
