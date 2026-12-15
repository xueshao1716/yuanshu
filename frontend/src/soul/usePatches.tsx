import useSWR from 'swr'
import { api } from '../api'

type Patch = {
  branch: string
  commit: string
  subject: string
  at: number | null
  stat: string
  files: string[]
}

type PatchList = {
  ok: boolean
  error?: string
  items: Patch[]
  state?: Record<string, { state: string }>
}

export function usePatches(refreshInterval = 60000) {
  const result = useSWR('autopatch-patches', () => api<PatchList>('/api/autopatch/patches'), { refreshInterval })
  const { data, error } = result
  const pending = !error && data?.ok ? data.items.length : 0
  return { data, error, pending, isLoading: result.isLoading, mutate: result.mutate }
}

// 菜单展开时读取一次，收起后不轮询。
export function PatchBadge() {
  const { pending } = usePatches(0)
  if (!pending) return null
  const label = `${pending} 个补丁待审`
  return <span className="ml-auto text-xs font-semibold tabular-nums text-pi-accent" title={label} aria-label={label}>{pending > 99 ? '99+' : pending}</span>
}

export function PatchLink() {
  const { pending } = usePatches()
  return pending > 0 ? <a className="inline-flex min-h-11 items-center text-pi-accent" href="#/soul?s=autopatch">{pending} 个补丁待审</a> : null
}
