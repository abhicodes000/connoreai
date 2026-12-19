import { FadeBlock } from "@/components/fade-block"

const costs = [
  ["Wasted tokens.", "The same background, sent again every session."],
  ["Drift.", "The agent contradicts decisions you made last week."],
  ["Guessing.", "Missing context becomes confident, wrong assumptions."],
  ["Dead sessions.", "Long projects hit the limit and lose their thread."],
]

export function Problem() {
  return (
    <>
      <FadeBlock>
        <p className="kicker">The problem</p>
        <h1>AI builds fast, then loses the plot.</h1>
        <p className="lede">
          Every session starts from zero. You re-explain the stack, re-paste files, and correct the same mistakes. Tokens go to repetition instead of building, the context window fills up, and quality drops. Then the session ends and you start over.
        </p>
      </FadeBlock>
      {costs.map(([title, body]) => (
        <FadeBlock key={title}>
          <h2>{title}</h2>
          <p className="lede">{body}</p>
        </FadeBlock>
      ))}
    </>
  )
}
