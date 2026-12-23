import type { summarizePendingDecisions } from './board-home-state.mjs'

export const decisionTTL: number
export const activityTTL: number
type Snapshot = { scope:number; observedAt:number }
export type Decision = { kind:'decision'; count:number; goal:string; insight:string }
export function homePeriod(hour:number): 'morning' | 'day' | 'dusk' | 'night'
export function freshDecision(
  snapshot: (Snapshot & { goals: Parameters<typeof summarizePendingDecisions>[0] }) | undefined,
  scope:number, now:number
): Decision | null
export function choosePresence(input:{
  scope:number; now:number; offline:boolean; decision:Decision | null
  sessions:readonly { id:string }[]
  busy?: Snapshot & { busy:readonly { id:string }[] }
}): Decision | { kind:'working'; session:string } | { kind:'idle' }
