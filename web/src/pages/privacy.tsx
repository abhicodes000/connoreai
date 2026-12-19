import { Link } from "react-router-dom"
import { BlurFade } from "@/components/ui/blur-fade"
import { LICENSE_HREF } from "@/site-links"
import { usePageMeta } from "@/use-page-meta"

export function Privacy() {
  usePageMeta(
    "Privacy · connore",
    "connore keeps the context layer on your machine. The early MCP list stores the email you submit. The site does not set tracking cookies.",
    "/privacy",
  )

  return (
    <section className="section">
      <BlurFade inView>
      <div className="wrap legal-doc">
        <p className="kicker">Privacy</p>
        <h2>What connore keeps.</h2>
        <p>The CLI runs on your machine. The context files stay in the repo. connore does not host a copy of your code.</p>
        <p>Your agent still sends what it reads to its model provider. That request is between you and the provider.</p>
        <h3>The early list</h3>
        <p>
          If you submit an email for Connore MCP, that email and the time are stored in a private file so we can write when it is ready. A second copy of that file is kept as a backup. We do not sell the list. The form asks for an email and nothing else. A hidden field is there to drop automated submissions.
        </p>
        <h3>This site</h3>
        <ul>
          <li>Your theme choice is stored in local storage on this device. It is not a cookie.</li>
          <li>Install clicks and waitlist joins are counted as numbers. Those counts do not include your email.</li>
          <li>The site does not set tracking cookies and does not run a third-party ad network.</li>
        </ul>
        <p>
          The package is <a href={LICENSE_HREF}>MIT licensed</a>. Questions go through the accounts in the <Link to={{ pathname: "/", hash: "contact" }}>contact section</Link>.
        </p>
      </div>
      </BlurFade>
    </section>
  )
}
