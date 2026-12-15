import useSWR from 'swr'
import { FollowupApi, GoalLoopApi } from '../api'
import PageHeader from '../components/PageHeader'
import Goals from './Goals'
import Followups from './Followups'
import './personal.css'

export default function Planning({ followups = false }: { followups?: boolean }) {
  const { data: history } = useSWR('goal-loop-history', GoalLoopApi.history, { shouldRetryOnError: false })
  const { data: tasks } = useSWR('followups', FollowupApi.list, { shouldRetryOnError: false })
  const active = history?.goals.filter(g => g.status !== 'done').length
  return (
    <div className="personal-page">
      <PageHeader title="目标与跟进" />
      <nav className="personal-tabs" aria-label="目标与跟进">
        <a href="#/goals" aria-current={!followups ? 'page' : undefined}>长期目标 <span>{active}</span></a>
        <a href="#/followups" aria-current={followups ? 'page' : undefined}>待跟进 <span>{tasks?.open.length}</span></a>
      </nav>
      {followups ? <Followups /> : <Goals />}
    </div>
  )
}
