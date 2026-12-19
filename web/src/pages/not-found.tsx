import { PixelLink } from "@/components/pixel-fill"
import { BlurFade } from "@/components/ui/blur-fade"
import { usePageMeta } from "@/use-page-meta"

export function NotFound() {
  usePageMeta(
    "Page not found · connore",
    "That page is not on the connore site.",
    "/privacy",
    "noindex,follow",
  )

  return (
    <section className="section not-found">
      <BlurFade inView>
      <div className="wrap">
        <p className="kicker">404</p>
        <h2>This page is not on the site.</h2>
        <p className="lede">The address does not match a page. The product and the install steps are on the home page.</p>
        <PixelLink to="/" arrow>Back to connore</PixelLink>
      </div>
      </BlurFade>
    </section>
  )
}
