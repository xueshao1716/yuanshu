import { useState } from 'react'
import { api } from '../api'
import type { usePatches } from './usePatches'

const PatchApi = {
  diff: (branch: string) => api<{ ok: boolean; diff?: string; error?: string; truncated?: boolean }>(
    `/api/autopatch/diff?branch=${encodeURIComponent(branch)}`),
  // 2026-10-28：先领一次性凭据（绑 commit sha），再凭它合并——防"批准 A、合并 B"
  approve: (branch: string) => api<{ ok: boolean; token?: string; sha?: string; error?: string }>('/api/autopatch/approve', { method: 'POST', body: { branch } }),
  merge: (branch: string, token: string) => api<{ ok: boolean; error?: string; reason?: string; conflict?: boolean; files?: string[] }>('/api/autopatch/merge', { method: 'POST', body: { branch, token } }),
  discard: (branch: string) => api<{ ok: boolean; error?: string }>('/api/autopatch/discard', { method: 'POST', body: { branch } }),
}

/** 把 `+115 −13` 说成人话；认不出来就不说。 */
function humanStat(stat: string): string {
  const m = String(stat || '').match(/(\d+)\s+files? changed,\s*(\d+)\s+insertions?\(\+\)(?:,\s*(\d+)\s+deletions?\(-\))?/i);
  if (!m) return String(stat || '')
  const [, files, ins, del] = m
  return `改了 ${files} 个文件，加了 ${ins} 行${del ? `、删了 ${del} 行` : ''}`
}

/** 去掉技术前缀，只留一句人话。 */
function cleanSubject(s: string): string {
  return String(s || '')
    .replace(/^autopatch\([^)]*\):\s*/i, '')
    .replace(/^\[[^\]]*\]\s*/, '[分类] ')
    .trim()
}

export default function AutoPatchCard({ patches }: { patches: ReturnType<typeof usePatches> }) {
  const { data, mutate, isLoading, error } = patches
  const state = data?.state || {}
  const [openDiff, setOpenDiff] = useState<string | null>(null)
  const [diff, setDiff] = useState('')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')

  const items = data?.items || []

  const showDiff = async (branch: string) => {
    if (openDiff === branch) { setOpenDiff(null); return }
    setBusy(branch); setMsg('')
    try {
      const r = await PatchApi.diff(branch)
      if (!r.ok) { setMsg(r.error || '读不到改动内容'); return }
      setDiff(r.diff || '')
      setOpenDiff(branch)
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 120)) }
    finally { setBusy('') }
  }

  const merge = async (branch: string) => {
    if (!window.confirm('用上这个改动？\n确认后它就会生效。')) return
    setBusy(branch); setMsg('')
    try {
      // ① 先领凭据：它绑定了"你现在看到的这一份"（commit sha）
      const ok = await PatchApi.approve(branch)
      if (!ok.ok || !ok.token) { setMsg(ok.error || '拿不到审批凭据，请重试'); return }
      // ② 凭据执行：如果这中间分支又被改过，sha 对不上会被拒
      const r = await PatchApi.merge(branch, ok.token)
      if (r.ok) setMsg('补丁已合并')
      else if (r.conflict) setMsg(r.error || '合并有冲突，请检查改动。')
      else setMsg(r.error || '没成功')
      await mutate()
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 120)) }
    finally { setBusy('') }
  }

  const discard = async (branch: string) => {
    if (!window.confirm('不要这个改动了？\n删掉之后系统还是原来的样子。')) return
    setBusy(branch); setMsg('')
    try {
      const r = await PatchApi.discard(branch)
      setMsg(r.ok ? '补丁已丢弃' : (r.error || '没成功'))
      await mutate()
    } catch (e: any) { setMsg(String(e?.message || e).slice(0, 120)) }
    finally { setBusy('') }
  }

  if (isLoading) return <p className="soul-hint" role="status">正在读取补丁…</p>
  if (error || !data?.ok) return <div className="soul-patches" role="alert">
    <p className="soul-hint">{data?.error || '暂时无法读取补丁'}</p>
    <button type="button" onClick={() => void mutate()}>重试</button>
  </div>

  return (
    <div className="soul-patches">
      {msg && <p className="soul-hint" role="status">{msg}</p>}
      {!items.length && <p className="soul-hint">暂无待审补丁</p>}
      {items.map(p => (
        <article key={p.branch} className="soul-record">
          <h3 className="font-semibold">{cleanSubject(p.subject)}</h3>
          <p className="tone-sources-dim">
            {state[p.branch]?.state === 'stale' && '已搁置多日 · '}
            {humanStat(p.stat)}
            {p.at ? ` · ${new Date(p.at).toLocaleString('zh-CN', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
          {!!p.files?.length && <details className="mt-2">
            <summary className="cursor-pointer text-sm">涉及 {p.files.length} 个文件</summary>
            <ul className="tone-sources-dim">{p.files.map(file => <li key={file}>{file}</li>)}</ul>
          </details>}
          <div className="soul-actions">
            <button type="button" disabled={!!busy} aria-expanded={openDiff === p.branch} onClick={() => showDiff(p.branch)}>
              {openDiff === p.branch ? '收起' : '看看改了什么'}
            </button>
            <button type="button" className="patch-accept" disabled={!!busy} onClick={() => merge(p.branch)}>用上这个改动</button>
            <button type="button" disabled={!!busy} onClick={() => discard(p.branch)}>不要这个改动</button>
          </div>
          {openDiff === p.branch && <pre>{diff || '没有差异'}</pre>}
        </article>
      ))}
    </div>
  )
}
