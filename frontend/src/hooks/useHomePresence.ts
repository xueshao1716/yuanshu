import { useEffect, useReducer, useSyncExternalStore } from 'react'
import useSWR, { mutate } from 'swr'
import { AgentStatusApi, presenceScope, GoalLoopApi } from '../api'
import { choosePresence, freshDecision, decisionTTL, activityTTL, type Decision } from '../lib/home-presence.mjs'

function subscribe(sync: () => void) {
  window.addEventListener('offline', sync)
  window.addEventListener('yuanshu-auth-change', sync)
  return () => {
    window.removeEventListener('offline', sync)
    window.removeEventListener('yuanshu-auth-change', sync)
  }
}

// Re-evaluate even if a hanging request never changes the SWR cache.
function useSnapshotScope(observedAt:number | undefined, ttl:number) {
  const [, refresh] = useReducer(n => n + 1, 0)
  useEffect(() => {
    if (!observedAt) return
    const timer = window.setTimeout(refresh, Math.max(0, observedAt + ttl - Date.now()))
    return () => clearTimeout(timer)
  }, [observedAt, ttl])
  return useSyncExternalStore(subscribe, presenceScope)
}

export function useHomeDecision(enabled:boolean) {
  const { data, error } = useSWR(enabled ? 'goal-loop-history' : null, GoalLoopApi.history,
    { refreshInterval:60000, errorRetryInterval:30000, revalidateOnReconnect:false })
  const scope = useSnapshotScope(data?.observedAt, decisionTTL)
  useEffect(() => {
    if (!enabled) return
    // A brief outage can be shorter than SWR's deduplication window. Discard
    // both request markers before the shared goal result unlocks activity.
    const reconnect = () => {
      void mutate('home-agent-status')
      void mutate('goal-loop-history')
    }
    window.addEventListener('online', reconnect)
    return () => window.removeEventListener('online', reconnect)
  }, [enabled])
  // Only null unlocks activity. An offline or still-loading queue is not empty.
  if (!enabled || !navigator.onLine) return undefined
  if (error) return null
  if (!data || data.scope !== scope) return undefined
  return freshDecision(data, scope, Date.now())
}

async function activity() {
  const scope = presenceScope(), observedAt = Date.now()
  const { busy } = await AgentStatusApi.get()
  return { scope, observedAt, busy }
}

export function useHomePresence(enabled:boolean, decision:Decision | null | undefined, sessions:{ id:string }[]) {
  const { data, error } = useSWR(enabled && decision === null ? 'home-agent-status' : null, activity,
    { refreshInterval:10000, errorRetryInterval:10000, revalidateOnReconnect:false })
  const scope = useSnapshotScope(data?.observedAt, activityTTL)
  return choosePresence({ scope, now:Date.now(), offline:!enabled || !navigator.onLine,
    decision:decision ?? null, sessions, busy:error || decision !== null ? undefined : data })
}
