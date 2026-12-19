import { Link } from "react-router-dom"
import { BlurFade } from "@/components/ui/blur-fade"
import { LICENSE_HREF } from "@/site-links"
import { usePageMeta } from "@/use-page-meta"

export function Terms() {
  usePageMeta(
    "Terms · connore",
    "The connore CLI is MIT licensed and free. The site describes the product. The MCP list is an early notice list, not a purchase.",
    "/terms",
  )

  return (
    <section className="section">
      <BlurFade inView>
      <div className="wrap legal-doc">
        <p className="kicker">Terms</p>
        <h2>Plain terms.</h2>
        <h3>The software</h3>
        <p>
          The connore CLI is published under the <a href={LICENSE_HREF}>MIT license</a>. You can install it, read it, and change it under that license. There is no hosted plan and no charge.
        </p>
        <h3>The site</h3>
        <p>This website describes the product. It is not a service that stores your repository. Commands on the setup page run on your machine when you choose to run them.</p>
        <h3>The early list</h3>
        <p>
          “Try early” adds your email to a notice list for Connore MCP. It is not a purchase, a seat, or a date. The CLI you install today stays the same.
        </p>
        <p>
          Read the <Link to="/privacy">privacy page</Link> for what the list stores.
        </p>
      </div>
      </BlurFade>
    </section>
  )
}
