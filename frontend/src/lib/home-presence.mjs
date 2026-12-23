import { summarizePendingDecisions } from './board-home-state.mjs'

export const decisionTTL = 90000
export const activityTTL = 20000

export function homePeriod(hour) {
  return hour < 5 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'day' : hour < 19 ? 'dusk' : 'night'
}

function fresh(snapshot, scope, now, ttl) {
  if (!snapshot || snapshot.scope !== scope) return false
  const age = now - snapshot.observedAt
  return age >= 0 && age < ttl
}

export function freshDecision(snapshot, scope, now) {
  if (!fresh(snapshot, scope, now, decisionTTL)) return null
  if (!Array.isArray(snapshot.goals)) return null
  const reachable = record => typeof record?.id === 'string' && record.id.trim()
  const goals = snapshot.goals.filter(reachable).map(({ id, status, insights }) => ({
    id, status, insights:Array.isArray(insights) ? insights.filter(reachable) : []
  }))
  const { count, first } = summarizePendingDecisions(goals)
  if (!first) return null
  return { kind:'decision', count, goal:first.goalId, insight:first.insight.id }
}

// File mtimes don't establish success, visibility or unread status.
// Only emit actions with a known in-app destination.
export function choosePresence({ scope, now, busy, sessions, decision, offline }) {
  if (!offline) {
    if (decision) return decision
    if (fresh(busy, scope, now, activityTTL) && Array.isArray(busy.busy)) {
      const active = new Set(busy.busy.map(item => item?.id))
      const session = sessions.find(item => item.id && active.has(item.id))
      if (session) return { kind:'working', session:session.id }
    }
  }
  return { kind:'idle' }
}
