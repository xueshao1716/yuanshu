import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { Database, ShieldCheck, Play, CheckCircle2, AlertTriangle, Download } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { DataGuardApi, type DataGuardDrill } from '../api'
import { toast } from '../components/shell/Toast'

// 数据保障：本地加密增量备份、可选网盘镜像、存储用量与迁移演练。
// 备份不包含凭据/token、设备授权、指纹；迁移演练只恢复到全新空目录并核对，不会动当前工作区。
const fmtBytes = (n: number) => {
  const v = Number(n) || 0
  if (v < 1024) return `${v} B`
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`
  if (v < 1024 * 1024 * 1024) return `${(v / 1024 / 1024).toFixed(1)} MB`
  return `${(v / 1024 / 1024 / 1024).toFixed(2)} GB`
}
const fmtTime = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const errText = (e: any) => String(e?.message || e || '操作失败').slice(0, 220)

export default function Guard() {
  const { data: st, error, mutate } = useSWR('data-guard-status', DataGuardApi.status, { revalidateOnFocus: true, shouldRetryOnError: false })
  const [busy, setBusy] = useState('')
  const [label, setLabel] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [mirror, setMirror] = useState('')
  const [drill, setDrill] = useState<DataGuardDrill | null>(null)
  useEffect(() => { if (st) setMirror(st.settings?.mirrorDir || '') }, [st?.settings?.mirrorDir])

  async function run(key: string, work: () => Promise<unknown>) {
    if (busy) return
    setBusy(key)
    try { await work(); await mutate() }
    catch (e) { toast(errText(e), 'error') }
    finally { setBusy('') }
  }
  const doBackup = () => void run('backup', async () => {
    const r = await DataGuardApi.backup({ label: label.trim(), passphrase: passphrase.trim() || undefined })
    setLabel('')
    if (!r.ok) return toast(`备份不完整：${r.warnings?.[0] || '请运行迁移演练查看报告'}`, 'error')
    const mirrorNote = r.mirror ? (r.mirror.ok ? ` · 网盘镜像 ${r.mirror.copiedObjects ?? 0} 个对象` : ` · 网盘镜像失败：${r.mirror.error || ''}`) : ''
    toast(`备份完成：新增 ${r.backup.newObjects} 个对象，复用 ${r.backup.reusedObjects} 个，共 ${fmtBytes(r.backup.totalBytes)}${mirrorNote}`, r.mirror && !r.mirror.ok ? 'error' : 'ok')
  })
  const doDrill = () => void run('drill', async () => {
    const r = await DataGuardApi.drill({ passphrase: passphrase.trim() || undefined })
    setDrill(r.drill)
    toast(r.drill.ok ? '迁移演练通过：七类数据核对一致，凭据/设备授权/指纹未照搬' : '迁移演练未通过，请查看报告', r.drill.ok ? 'ok' : 'error')
  })
  const saveMirror = () => void run('mirror', async () => {
    const r = await DataGuardApi.settings(mirror.trim())
    setMirror(r.settings.mirrorDir || '')
    toast(r.settings.mirrorDir ? '已保存可选网盘镜像目录' : '已清空网盘镜像目录', 'ok')
  })

  const latestDrill: DataGuardDrill | null = drill || (st?.lastDrill && (st.lastDrill as any).summary) || ((st?.lastDrill as any)?.categories ? (st!.lastDrill as DataGuardDrill) : null)
  const labels = Object.fromEntries((st?.categories || []).map(c => [c.key, c.label]))
  const checks = latestDrill?.checks || {}
  const checkOk = (v: boolean | undefined, fallback: boolean | undefined) => (v !== undefined ? v : !!fallback)

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        <PageHeader title="数据保障" description="本地加密增量备份、可选网盘镜像、存储用量与迁移演练。" />
        <p className="text-xs text-pi-dim leading-relaxed">
          备份保存在用户目录的独立仓库里（不随工作区清空而丢失），文件内容用 AES-256-GCM 加密、密钥由 scrypt 从本机密钥文件或你输入的口令派生。
          <strong className="text-pi-text">密钥文件/口令不会进备份或网盘</strong>；换电脑恢复时请单独带过去。
          备份与恢复<strong className="text-pi-text">绝不携带凭据/token、设备授权、指纹</strong>，恢复到另一台电脑也不会照搬。
        </p>
        {error && <p role="alert" className="panel p-3 text-sm text-pi-danger">读取失败：{errText(error)}</p>}
        {!st && !error && <p className="text-sm text-pi-dim2">正在读取备份状态（会扫描一次存储用量）…</p>}
        {st && <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="panel p-3"><div className="text-[11px] text-pi-dim2">备份仓库</div><div className="text-xs mt-1 break-all">{st.paths.backupRoot}</div><div className="text-[11px] text-pi-dim2 mt-1">快照 {st.snapshots.length} 份 · 仓库占用 {fmtBytes(st.usage.backup.bytes)}</div></div>
            <div className="panel p-3"><div className="text-[11px] text-pi-dim2">加密</div><div className="text-xs mt-1">{st.repo.algorithm || st.encryption.algorithm} · {st.repo.kdf || st.encryption.kdf}</div><div className="text-[11px] text-pi-dim2 mt-1">仓库{st.repo.exists ? `已创建于 ${fmtTime(st.repo.createdAt)}` : '尚未创建（首次备份时创建）'}</div></div>
            <div className="panel p-3"><div className="text-[11px] text-pi-dim2">本机密钥文件</div><div className="text-xs mt-1 break-all">{st.keyFile.path}</div><div className="text-[11px] text-pi-dim2 mt-1">{st.keyFile.exists ? '已存在（不随备份复制）' : '尚未生成（首次无口令备份时生成）'}</div></div>
            <div className="panel p-3"><div className="text-[11px] text-pi-dim2">待备份源数据</div><div className="text-xs mt-1">{st.usage.source.files} 个文件 · {fmtBytes(st.usage.source.bytes)}</div><div className="text-[11px] text-pi-dim2 mt-1">仅收白名单七类；已跳过 {st.usage.excludedForbiddenSeen ?? 0} 个凭据/授权/指纹类文件</div></div>
          </div>

          <section className="panel p-4 space-y-3" aria-label="备份与演练">
            <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><ShieldCheck size={15} aria-hidden="true" />备份与迁移演练</h2>
            <div className="flex flex-wrap gap-2">
              <input className="input-pi min-h-11 text-sm flex-1 min-w-[220px]" aria-label="备份备注" placeholder="备份备注（可选，如：升级前）" value={label} onChange={e => setLabel(e.target.value)} maxLength={120} />
              <input type="password" autoComplete="off" className="input-pi min-h-11 text-sm w-full sm:w-64" aria-label="备份口令" placeholder="口令（可选；留空用本机密钥文件）" value={passphrase} onChange={e => setPassphrase(e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn-primary min-h-11 px-4 text-sm inline-flex items-center gap-1.5" disabled={!!busy} onClick={doBackup}><Download size={15} aria-hidden="true" />{busy === 'backup' ? '备份中…' : '立即增量备份'}</button>
              <button type="button" className="btn-ghost min-h-11 px-4 text-sm inline-flex items-center gap-1.5" disabled={!!busy || st.snapshots.length === 0} onClick={doDrill}><Play size={14} aria-hidden="true" />{busy === 'drill' ? '演练中…' : '迁移演练（恢复到空目录）'}</button>
            </div>
            <p className="text-[11px] text-pi-dim2">增量备份：相同内容只存一份对象，快照记录当前全部文件；首次备份会加密全量内容。迁移演练只恢复到全新空目录、核对七类数据和完整性后清理临时目录，不会动当前工作区；<strong className="text-pi-text">恢复目标必须为空目录</strong>（防止覆盖现有数据）。若首次用口令创建过仓库，之后备份/演练请填同一口令；留空则使用本机密钥文件。</p>
          </section>

          <section className="panel p-4 space-y-2" aria-label="存储用量">
            <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Database size={15} aria-hidden="true" />存储用量</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[11px] text-pi-dim2"><th className="py-1.5 pr-3 font-normal">类别</th><th className="py-1.5 pr-3 font-normal">文件数</th><th className="py-1.5 pr-3 font-normal">大小</th><th className="py-1.5 font-normal">占比</th></tr></thead>
                <tbody>
                  {st.usage.categories.map(c => <tr key={c.key} className="border-t border-pi-border-soft">
                    <td className="py-1.5 pr-3 text-pi-text">{c.label}</td><td className="py-1.5 pr-3 text-pi-dim">{c.files}</td><td className="py-1.5 pr-3 text-pi-dim">{fmtBytes(c.bytes)}</td>
                    <td className="py-1.5 w-1/3"><div className="h-1.5 rounded overflow-hidden bg-pi-bg2"><div className="h-full bg-pi-accent" style={{ width: `${st.usage.source.bytes ? Math.min(100, (c.bytes / st.usage.source.bytes) * 100) : 0}%` }} /></div></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-pi-dim2">源数据合计 {st.usage.source.files} 个文件 / {fmtBytes(st.usage.source.bytes)}；备份仓库（含密文对象、快照、索引）{fmtBytes(st.usage.backup.bytes)} / {st.usage.backup.files} 个文件。</p>
          </section>

          <section className="panel p-4 space-y-3" aria-label="可选网盘镜像">
            <h2 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5"><Database size={15} aria-hidden="true" />可选网盘镜像</h2>
            <div className="flex flex-wrap gap-2">
              <input className="input-pi min-h-11 text-sm flex-1 min-w-[240px]" aria-label="网盘镜像目录" placeholder="本机同步盘目录（如 OneDrive/坚果云 的某个文件夹；留空关闭）" value={mirror} onChange={e => setMirror(e.target.value)} maxLength={500} />
              <button type="button" className="btn-ghost min-h-11 px-3 text-sm" disabled={!!busy} onClick={saveMirror}>{busy === 'mirror' ? '保存中…' : '保存镜像目录'}</button>
            </div>
            <p className="text-[11px] text-pi-dim2">每次备份后只把<strong className="text-pi-text">加密对象、快照、索引</strong>复制到这个目录；密钥/口令不会复制到网盘。可填 OneDrive、坚果云、iCloud 等同步盘里的文件夹。</p>
          </section>

          {latestDrill && <section className="panel p-4 space-y-3" aria-label="迁移演练结果">
            <h3 className="text-sm font-semibold text-pi-text inline-flex items-center gap-1.5">
              {latestDrill.ok ? <CheckCircle2 size={16} aria-hidden="true" /> : <AlertTriangle size={16} aria-hidden="true" />}
              迁移演练：{latestDrill.ok ? '通过' : '未通过'}
            </h3>
            <p className="text-xs text-pi-dim2 break-all">快照 {latestDrill.snapshotId || '—'} · {fmtTime(latestDrill.at)} · 恢复 {latestDrill.restoredFiles ?? '?'} 个文件 / {fmtBytes(latestDrill.restoredBytes || 0)} · 校验哈希 {latestDrill.verifiedHashes ?? '?'} 个</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {Object.keys(labels).map(key => {
                const n = latestDrill.categories?.[key] ?? 0
                const expected = latestDrill.manifestCounts?.[key]
                return <div key={key} className={`rounded-pi-md border p-2 text-xs ${expected != null && n !== expected ? 'border-pi-danger/50 text-pi-danger' : 'border-pi-border-soft text-pi-text'}`}>{labels[key]}：恢复 {n}{expected != null ? ` / 清单 ${expected}` : ''}</div>
              })}
            </div>
            {!!latestDrill.missingCategories?.length && <p className="text-xs text-pi-warning">源数据里本来就没有这些类别（演练不影响）：{latestDrill.missingCategories.map(k => labels[k] || k).join('、')}</p>}
            <ul className="text-xs text-pi-text space-y-1">
              {latestDrill.projectFiles?.invalidIndex && <li className="text-pi-danger">项目索引无法核对，请检查原工作区的记忆/项目.json。</li>}
              {latestDrill.projectFiles && <li>项目引用文件 {latestDrill.projectFiles.total} 个，缺失 {latestDrill.projectFiles.missing} 个。</li>}
              {!!latestDrill.skippedLarge && <li className="text-pi-danger">备份时跳过了 {latestDrill.skippedLarge} 个超过 100 MiB 的文件，请单独迁移。</li>}
              <li>{checkOk(checks.noCredentialCopied, checks.credentialsCopied === false) ? '✓' : '✗'} 凭据/token 不照搬（凭据不进入备份与恢复目标）</li>
              <li>{checkOk(checks.noDeviceAuthCopied, checks.deviceAuthorizationCopied === false) ? '✓' : '✗'} 设备授权不照搬（设备令牌/配对日志不进入恢复目标）</li>
              <li>{checkOk(checks.noFingerprintCopied, checks.fingerprintCopied === false) ? '✓' : '✗'} 指纹/设备标识不照搬</li>
              <li>{latestDrill.integrityOk ? '✓' : '✗'} 加密对象逐个解密并校验 sha256；{latestDrill.countsMatch ? '✓' : '✗'} 七类计数与快照清单一致；{latestDrill.tempCleaned ? '✓' : '✗'} 临时目录已清理</li>
            </ul>
          </section>}

          <section className="panel p-4 space-y-2" aria-label="备份快照">
            <h2 className="text-sm font-semibold text-pi-text">备份快照 <span className="text-[11px] text-pi-dim2 font-normal">（新的在前；每次备份都记录当时的完整文件清单，内容寻址去重）</span></h2>
            {st.snapshots.length === 0 && <p className="text-xs text-pi-dim2">还没有快照。点「立即增量备份」做第一次加密备份。</p>}
            <ul className="space-y-1">
              {st.snapshots.slice().reverse().map(s => <li key={s.id} className="rounded-pi-md border border-pi-border-soft p-2.5 text-xs flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-pi-text break-all">{s.label || '自动备份'}</span>
                {s.complete === false && <span className="text-pi-danger">备份不完整</span>}
                <span className="text-pi-dim2">{fmtTime(s.createdAt)}</span>
                <span className="text-pi-dim2">{s.fileCount} 个文件 / {fmtBytes(s.bytes)}</span>
                {s.newObjects != null && <span className="text-pi-dim2">新增对象 {s.newObjects} · 复用 {s.reusedObjects ?? 0}</span>}
                <code className="text-[10px] text-pi-dim2 ml-auto">{s.id}</code>
              </li>)}
            </ul>
          </section>

          <section className="panel p-4 space-y-2 text-xs text-pi-dim" aria-label="备份范围与排除">
            <h3 className="text-sm font-semibold text-pi-text">备份范围（七类）</h3>
            <div className="flex flex-wrap gap-1.5">{(st.categories || []).map(c => <span key={c.key} className="px-2 py-0.5 rounded-pi-pill border border-pi-border-soft text-pi-dim">{c.label}</span>)}</div>
            <p>项目与任务记录、记忆、会话（.jsonl）、偏好、技能、公仔（companion.json + portraits）、定时任务。除项目目录外，仅按项目引用收集交付、workshop-out、生成物、工程、素材中的文件。单文件超过 100 MiB 请单独迁移。</p>
            <h3 className="text-sm font-semibold text-pi-text pt-1">明确不备份（换机恢复不会照搬）</h3>
            <p>{st.excluded.join(' · ')}</p>
            <p className="text-pi-dim2">恢复/迁移请用 CLI：<code>node scripts/data-guard.mjs restore --target-workspace DIR --target-sessions DIR --target-agent DIR</code>（目标必须为空目录；密钥/口令需同一份）。</p>
          </section>
        </>}
      </div>
    </div>
  )
}
