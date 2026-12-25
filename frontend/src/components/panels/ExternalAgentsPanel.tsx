// ══════════════════════════════════════════════════════════
// ExternalAgentsPanel —— 设置页「外部智能体」开关（2026-11-19）
// 元枢的 delegate_external 能把编码活派给本机的命令行智能体（Claude Code / Codex / 通义 Qwen Code 等）。
// 总开关 + 每天次数 + 每个智能体单独勾选；没装的显示安装命令。
// ══════════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { CheckCircle2, AlertTriangle } from 'lucide-react'
import { api, SystemApi, type ExternalAgentsStatus } from '../../api'
import { toast } from '../shell/Toast'

export default function ExternalAgentsPanel() {
  const [st, setSt] = useState<ExternalAgentsStatus | null>(null)
  const [busy, setBusy] = useState(false)

  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [providers, setProviders] = useState<{ provider: string; hasKey: boolean; baseUrl?: string; models?: string[] }[]>([])
  const [codexProvider, setCodexProvider] = useState('')
  const [codexModel, setCodexModel] = useState('')
  const [codexBaseUrl, setCodexBaseUrl] = useState('')
  const [qwenProvider, setQwenProvider] = useState('')
  const [qwenModel, setQwenModel] = useState('')
  const [qwenBaseUrl, setQwenBaseUrl] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const load = () => {
    setFailed(false)
    setAttempt(n => n + 1)
  }
  useEffect(() => {
    let active = true
    SystemApi.externalAgents()
      .then(value => {
        if (!active) return
        setSt(value)
        setCodexProvider(value.codexProfile?.provider || '')
        setCodexModel(value.codexProfile?.model || '')
        setCodexBaseUrl(value.codexProfile?.baseUrl || '')
        setQwenProvider(value.qwenProfile?.provider || '')
        setQwenModel(value.qwenProfile?.model || '')
        setQwenBaseUrl(value.qwenProfile?.baseUrl || '')
      })
      .catch(() => { if (active) setFailed(true) })
    api<{ providers: { provider: string; hasKey: boolean; baseUrl?: string; models?: string[] }[] }>('/api/models/manage')
      .then(r => { if (active) setProviders((r.providers || []).filter(p => p.hasKey)) })
      .catch(() => {})
    return () => { active = false }
  }, [attempt])

  const save = async (patch: { enabled?: boolean; dailyCap?: number; agents?: Record<string, boolean> }) => {
    setBusy(true)
    try {
      const next = await SystemApi.saveExternalAgents(patch)
      setSt(s => ({ ...next, agents: s?.agents }))
      if (patch.enabled !== undefined) toast(patch.enabled ? '已开启：元枢可以把编码活派给勾选的外部智能体' : '已关闭外部智能体', 'ok')
    } catch (e: any) {
      toast(String(e?.message || e), 'error')
    } finally { setBusy(false) }
  }

  const saveCodexProfile = async () => {
    if (profileBusy) return
    setProfileBusy(true)
    try {
      const provider = codexProvider.trim()
      const model = codexModel.trim()
      const profile = provider && model ? { provider, model, ...(codexBaseUrl.trim() ? { baseUrl: codexBaseUrl.trim() } : {}) } : null
      const next = await SystemApi.saveExternalAgents({ codexProfile: profile })
      setSt(s => ({ ...next, agents: s?.agents }))
      toast(profile ? '已保存 Codex 隔离接入配置' : '已清除隔离配置，Codex 将使用自己的默认配置', 'ok')
    } catch (e: any) {
      toast(String(e?.message || e), 'error')
    } finally { setProfileBusy(false) }
  }

  const saveQwenProfile = async () => {
    if (profileBusy) return
    setProfileBusy(true)
    try {
      const provider = qwenProvider.trim()
      const model = qwenModel.trim()
      const profile = provider && model ? { provider, model, ...(qwenBaseUrl.trim() ? { baseUrl: qwenBaseUrl.trim() } : {}) } : null
      const next = await SystemApi.saveExternalAgents({ qwenProfile: profile })
      setSt(s => ({ ...next, agents: s?.agents }))
      toast(profile ? '已保存 Qwen 隔离接入配置' : '已清除 Qwen 隔离配置，Qwen 将使用自己的默认配置', 'ok')
    } catch (e: any) {
      toast(String(e?.message || e), 'error')
    } finally { setProfileBusy(false) }
  }

  if (failed) return (
    <div role="alert" className="flex items-center gap-2 text-sm text-pi-text">
      读取协作智能体失败
      <button type="button" className="btn-ghost min-h-11 px-3" onClick={load}>重试</button>
    </div>
  )
  if (!st) return <div role="status" className="text-xs text-pi-dim2">读取中…</div>
  const on = st.enabled
  const selectedProvider = providers.find(p => p.provider === codexProvider)
  const selectedQwenProvider = providers.find(p => p.provider === qwenProvider)

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <button
          role="switch"
          aria-checked={on}
          aria-label="外部智能体"
          disabled={busy}
          onClick={() => save({ enabled: !on })}
          className="relative w-11 h-6 rounded-full transition-colors flex-shrink-0"
          style={{ background: on ? 'var(--pi-accent)' : 'var(--pi-border)' }}
        >
          <span
            className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all"
            style={{ left: on ? '22px' : '2px', boxShadow: '0 1px 3px rgba(0,0,0,.3)' }}
          />
        </button>
        <div className="min-w-0">
          <div className="text-[13px] text-pi-text">{on ? '已开启' : '已关闭'}</div>
          <div className="text-[11px] text-pi-dim2">今天已用 {st.usedToday} / {st.dailyCap} 次</div>
        </div>
        <label className="ml-auto flex items-center gap-2 text-[12px] text-pi-dim">
          每天最多
          <input
            type="number" min={0} max={50}
            defaultValue={st.dailyCap}
            disabled={busy}
            onBlur={e => { const n = Number(e.target.value); if (n !== st.dailyCap) save({ dailyCap: n }) }}
            className="w-16 px-2 py-1 rounded bg-pi-bg border border-pi-border text-pi-text text-xs"
          />
          次
        </label>
      </div>
      <div className="space-y-1">
        {Object.entries(st.agents || {}).map(([id, a]) => (
          <div key={id} className="flex items-center gap-2 text-[12px]">
            <input
              type="checkbox"
              aria-label={`允许派给 ${a.label}`}
              checked={!!st.on?.[id]}
              disabled={busy || (!a.available && !st.on?.[id])}
              onChange={e => save({ agents: { [id]: e.target.checked } })}
            />
            {a.available
              ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              : <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
            <span className="text-pi-text">{a.label}</span>
            <span className="text-pi-dim2 truncate" title={a.available ? '' : a.install}>{a.available ? a.version : `${a.reason}${a.install ? `（安装：${a.install}）` : ''}`}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-pi-border-soft pt-3 space-y-2">
        <div className="text-[13px] font-medium text-pi-text">Codex 隔离接入（可选）</div>
        <p className="text-[11px] leading-5 text-pi-dim2">
          给元枢派出的 Codex 使用独立 CODEX_HOME 和最小 config.toml，不读也不改你全局 ~/.codex 的 skills、旧线程 provider 等配置。
          API Key 沿用模型中心已保存的密钥，只经运行期环境变量注入，不写进 config.toml；留空服务商/模型则沿用 Codex 自己的配置。
        </p>
        <div className="grid sm:grid-cols-3 gap-2 text-[12px] text-pi-dim">
          <label className="min-w-0">服务商
            <input list="codex-profile-providers" className="input-pi mt-1 w-full !py-1.5 text-xs" placeholder="如 aieyra"
              value={codexProvider} onChange={e => setCodexProvider(e.target.value)} />
          </label>
          <label className="min-w-0">模型
            <input list="codex-profile-models" className="input-pi mt-1 w-full !py-1.5 text-xs" placeholder="如 gpt-6.3-astra"
              value={codexModel} onChange={e => setCodexModel(e.target.value)} />
          </label>
          <label className="min-w-0">Base URL 覆盖（可选）
            <input className="input-pi mt-1 w-full !py-1.5 text-xs" placeholder={selectedProvider?.baseUrl || 'https://…/v1'}
              value={codexBaseUrl} onChange={e => setCodexBaseUrl(e.target.value)} />
          </label>
        </div>
        <datalist id="codex-profile-providers">{providers.map(p => <option key={p.provider} value={p.provider} />)}</datalist>
        <datalist id="codex-profile-models">{(selectedProvider?.models || []).map(id => <option key={id} value={id} />)}</datalist>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary touch-hit min-h-11 px-3 text-xs" disabled={profileBusy} onClick={() => void saveCodexProfile()}>
            {profileBusy ? '保存中…' : '保存 Codex 接入'}
          </button>
          {st.codexProfile && <span className={`text-[11px] ${st.codexProfile.ready ? 'text-pi-success' : 'text-pi-warning'}`}>
            {st.codexProfile.ready ? `已就绪 · ${st.codexProfile.provider} / ${st.codexProfile.model}` : `未就绪：${st.codexProfile.reason || '缺少密钥或地址'}`}
          </span>}
        </div>
      </div>
      <div className="border-t border-pi-border-soft pt-3 space-y-2">
        <div className="text-[13px] font-medium text-pi-text">Qwen Code 隔离接入（可选）</div>
        <p className="text-[11px] leading-5 text-pi-dim2">
          给元枢派出的 Qwen Code 使用独立 QWEN_HOME 和最小 settings.json（OpenAI 兼容 Responses 线路），不读也不改你全局 ~/.qwen 的登录、模型与其它配置。
          API Key 沿用模型中心已保存的密钥，只经运行期环境变量注入，不写进 settings.json；留空服务商/模型则沿用 Qwen 自己的配置。
        </p>
        <div className="grid sm:grid-cols-3 gap-2 text-[12px] text-pi-dim">
          <label className="min-w-0">服务商
            <input list="qwen-profile-providers" className="input-pi mt-1 w-full !py-1.5 text-xs" placeholder="如 aieyra"
              value={qwenProvider} onChange={e => setQwenProvider(e.target.value)} />
          </label>
          <label className="min-w-0">模型
            <input list="qwen-profile-models" className="input-pi mt-1 w-full !py-1.5 text-xs" placeholder="如 gpt-6.3-astra"
              value={qwenModel} onChange={e => setQwenModel(e.target.value)} />
          </label>
          <label className="min-w-0">Base URL 覆盖（可选）
            <input className="input-pi mt-1 w-full !py-1.5 text-xs" placeholder={selectedQwenProvider?.baseUrl || 'https://…/v1'}
              value={qwenBaseUrl} onChange={e => setQwenBaseUrl(e.target.value)} />
          </label>
        </div>
        <datalist id="qwen-profile-providers">{providers.map(p => <option key={p.provider} value={p.provider} />)}</datalist>
        <datalist id="qwen-profile-models">{(selectedQwenProvider?.models || []).map(id => <option key={id} value={id} />)}</datalist>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary touch-hit min-h-11 px-3 text-xs" disabled={profileBusy} onClick={() => void saveQwenProfile()}>
            {profileBusy ? '保存中…' : '保存 Qwen 接入'}
          </button>
          {st.qwenProfile && <span className={`text-[11px] ${st.qwenProfile.ready ? 'text-pi-success' : 'text-pi-warning'}`}>
            {st.qwenProfile.ready ? `已就绪 · ${st.qwenProfile.provider} / ${st.qwenProfile.model}` : `未就绪：${st.qwenProfile.reason || '缺少密钥或地址'}`}
          </span>}
        </div>
      </div>
    </div>
  )
}
