import { FadeBlock } from "@/components/fade-block"
import { DirectionSteps, GuideStack } from "@/components/diagrams"

export function Layer() {
  return (
    <>
      <FadeBlock>
        <p className="kicker">The layer</p>
        <h1>Give your agent a memory it can query.</h1>
        <p className="lede">
          Six layers in one context database. Build knowledge, a build order, and your own notes, indexed so the agent opens only what the task needs. One layer, every tool.
        </p>
      </FadeBlock>
      <FadeBlock>
        <div className="diagram diagram-still"><GuideStack /></div>
        <p className="kicker"><b>01</b> Foundation</p>
        <h2>Build knowledge.</h2>
        <p className="lede">Architecture, frontend, backend, and integrations. The agent reads this instead of guessing.</p>
      </FadeBlock>
      <FadeBlock>
        <div className="diagram diagram-still"><DirectionSteps /></div>
        <p className="kicker"><b>02</b> Direction</p>
        <h2>A build order.</h2>
        <p className="lede">A suggested path, so it plans before it types. Your own plan wins.</p>
      </FadeBlock>
      <FadeBlock>
        <p className="kicker"><b>03</b> Memory</p>
        <h2>The next session.</h2>
        <p className="lede">Decisions, fixes, and where the work stopped carry over.</p>
      </FadeBlock>
      <FadeBlock>
        <p className="kicker"><b>04</b> Yours</p>
        <h2>Above the library.</h2>
        <p className="lede">References, taste, and rules. Updates never rewrite them.</p>
      </FadeBlock>
      <FadeBlock>
        <p className="kicker"><b>05</b> Guard</p>
        <h2>Checked, reversible.</h2>
        <p className="lede">What enters the layer is checked, and a run can be reversed.</p>
      </FadeBlock>
      <FadeBlock>
        <p className="kicker"><b>06</b> Reach</p>
        <h2>Every agent.</h2>
        <p className="lede">One index. Switch tools and the context stays.</p>
      </FadeBlock>
      <FadeBlock>
        <p className="lede">Each layer works alone. Together they change how an agent builds.</p>
      </FadeBlock>
    </>
  )
}
