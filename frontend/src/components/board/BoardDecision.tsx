import { ArrowRight, CircleDot } from 'lucide-react'
import type { PendingDecision } from '../../lib/board-home-state.mjs'

export default function BoardDecision({ decision, count }: { decision: PendingDecision; count: number }) {
  const { goalId, goalTitle, insight } = decision
  const href = `#/goals?goal=${encodeURIComponent(goalId)}&insight=${encodeURIComponent(insight.id)}`
  return <section className="board-decision" aria-labelledby="board-decision-title">
    <div className="board-decision-copy">
      <div className="board-decision-kicker"><CircleDot size={14} aria-hidden="true" />待你决定{count > 1 && <span>另有 {count - 1} 条</span>}</div>
      <h2 id="board-decision-title">{goalTitle}</h2>
      <p>{insight.problem}</p>
    </div>
    <a className="board-decision-link" href={href}>查看并选择<ArrowRight size={16} aria-hidden="true" /></a>
  </section>
}
