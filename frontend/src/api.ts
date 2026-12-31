import type { Model, Session, ChatMessage, SessionMessages, Artifact, AssetDelivery, SkillSummary, StoryProject, StoryGenerationRun, StoryFilm, StoryPlanStep, StoryRecipe, StoryEpisode, StoryEpisodeGroup, StoryAdaptResult, StoryMethod, StoryFilmPlan, StoryTimelinePlan, StoryRunDeleteResult, StoryDialogueAuditResult, StoryDialogueDoctorResult, StoryCraftEngine, StoryCraftAudit, StoryLineTimeline } from './types'
import { parseSseBlocks, type RunEvent, type RunStatus } from './lib/run-events'
import { rememberDownload } from './lib/downloads'
import { saveNativeDownload } from './lib/native-download'
import { requestBrowserSave, writeBrowserSave } from './lib/browser-save'
import { fileAccess } from './lib/file-access'
import type { WorkExplanationData } from './lib/work-explanation'
import { consumeHashToken } from './lib/hash-token.mjs'
import { consumeProfileHandoff, mergeProfileHandoff } from './lib/profile-handoff.mjs'
import { createTicketStore, ticketScopeForUrl, withTicketParam } from './lib/media-ticket'

// ── 本地鉴权 ──
// 元枢只把访问令牌留在当前设备的浏览器存储中；旧 key 只用于一次性迁移，避免升级后掉线。
const LOCAL_TOKEN_KEY = 'yuanshu_access_token'
const LOCAL_API_BASE_KEY = 'yuanshu_api_base'
const LEGACY_TOKEN_KEY = 'pi_web_token'
const LEGACY_API_BASE_KEY = 'pi_api_base'

function readLocal(key: string, legacyKey?: string) {
  try {
    const current = localStorage.getItem(key) || ''
    if (current || !legacyKey) return current
    const legacy = localStorage.getItem(legacyKey) || ''
    if (legacy) {
      localStorage.setItem(key, legacy)
      localStorage.removeItem(legacyKey)
    }
    return legacy
  } catch { return '' }
}

// 安装版快捷方式带 #t=令牌 打开：先落盘再读，免手输令牌
try { if (typeof window !== 'undefined') consumeHashToken({ location: window.location, history: window.history, storage: localStorage, tokenKey: LOCAL_TOKEN_KEY, apiBaseKey: LOCAL_API_BASE_KEY }) } catch {}
// 账号档案跨源交接：切换过来时把「标签+地址」并进本地列表（不含令牌）。
// 不做这一步，换到另一个地址后档案列表就是空的——用户会以为"啥都没有了"。
try {
  if (typeof window !== 'undefined') {
    const incoming = consumeProfileHandoff({ location: window.location, history: window.history })
    if (incoming.length) {
      const raw = localStorage.getItem('yuanshu-profiles')
      const local = raw ? JSON.parse(raw) : []
      localStorage.setItem('yuanshu-profiles', JSON.stringify(mergeProfileHandoff(local, incoming)))
    }
  }
} catch {}
let _token = readLocal(LOCAL_TOKEN_KEY, LEGACY_TOKEN_KEY)
let _apiBase = readLocal(LOCAL_API_BASE_KEY, LEGACY_API_BASE_KEY)

// A home snapshot is valid only within one login and one uninterrupted connection.
let generation = 0
export const presenceScope = () => generation
if (typeof window !== 'undefined') window.addEventListener('offline', () => { generation++ })
export function setToken(t: string) { generation++; _token = t; try { localStorage.setItem(LOCAL_TOKEN_KEY, t); localStorage.removeItem(LEGACY_TOKEN_KEY) } catch {} resetMediaTickets(); window.dispatchEvent(new Event('yuanshu-auth-change')) }
export function getToken() { return _token }
export function setApiBase(b: string) { _apiBase = b.replace(/\/+$/, ''); try { localStorage.setItem(LOCAL_API_BASE_KEY, _apiBase); localStorage.removeItem(LEGACY_API_BASE_KEY) } catch {} window.dispatchEvent(new Event('yuanshu-auth-change')) }
export function getApiBase() { return _apiBase.replace(/\/+$/, '') }

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const base = getApiBase()
  if (!base) return path
  return `${base}/${path.replace(/^\/+/, '')}`
}

export function webSocketUrl(path: string): string {
  const base = getApiBase()
  if (/^wss?:\/\//i.test(path)) return path
  if (base) {
    const httpBase = base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:')
    return `${httpBase}/${path.replace(/^\/+/, '')}`
  }
  const protocol = typeof location !== 'undefined' && location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = typeof location !== 'undefined' ? location.host : ''
  return `${protocol}//${host}/${path.replace(/^\/+/, '')}`
}

// ── AUTH-003（2026-11-13）：长期令牌不再进 URL，媒体改用 60 秒短时票据 ─────────
// 票据由 POST /api/ticket 用 Bearer 换；同一 scope 45 秒内复用，票快过期时后台续期。
// 换不到票（旧后端 / 网络抖动）时降级回旧的 ?token=，并 console.warn 一次。
const _mediaTickets = createTicketStore(async (scope) => {
  const r = await api<{ ticket: string; exp: number; scope?: string }>('/api/ticket', {
    method: 'POST', body: { scope }, timeoutMs: 8000,
  })
  return { ticket: r?.ticket, exp: r?.exp }
})
let _ticketFallbackWarned = false

function warnTicketFallbackOnce(): void {
  if (_ticketFallbackWarned) return
  _ticketFallbackWarned = true
  console.warn('[元枢] 短时票据不可用（POST /api/ticket 失败），这次先回退旧的 ?token=（AUTH-003 过渡期，服务端会打 deprecated 日志）')
}

/** 取一张媒体票据（带 Bearer 换票；失败返回 null，由调用方决定降级）。 */
export async function getMediaTicket(scope: string): Promise<string | null> {
  if (!scope) return null
  const ticket = await _mediaTickets.get(scope)
  if (!ticket) warnTicketFallbackOnce()
  return ticket
}

/** 登录/换令牌后清空票据桶，并预取一张文件票：首屏图片就不用等换票，少一个降级窗口。 */
function resetMediaTickets(): void {
  _mediaTickets.clear()
  _ticketFallbackWarned = false
  if (_token) void _mediaTickets.get('file:')
}

/** 旧规则兜底（2.216 随服务端 ?token= 一起删）：服务端 checkAuth 仍接受，但会打 deprecated 日志。 */
function legacyMediaUrl(url: string, scope: string): string {
  if (scope === 'file:') return fileAccess(url, getApiBase(), _token).url
  const base = getApiBase() || ''
  if (!_token || /[?&]token=/.test(url)) return `${base}${url}`
  const separator = url.includes('?') ? '&' : '?'
  return `${base}${url}${separator}token=${encodeURIComponent(_token)}`
}

/**
 * 给 <img>/<audio>/<video> 补鉴权：能拿到票据就用 ?ticket=，
 * 拿不到（票据接口不可用）才退回旧的 ?token=——两条路都通，图不会因为改鉴权裂掉。
 */
export function withFileToken(url: string): string {
  if (!url) return url
  const scope = ticketScopeForUrl(url)
  if (!scope) return url
  const ticket = _mediaTickets.sync(scope)
  if (ticket) return withTicketParam(url, getApiBase(), ticket)
  warnTicketFallbackOnce()
  return legacyMediaUrl(url, scope)
}

/** 外链图片走同源代理（防盗链/混合内容/CSP 一次消除）。
 *  注意：/api/proxy/image 不在 AUTH-003 的票据白名单里（白名单只有 /api/ws/file、/api/media/ 子路径、
 *  /api/<一段>/stream），所以这里仍用 ?token=——下一期要么把它纳入票据白名单，要么改成
 *  Bearer+blob，才能彻底不留长期令牌。 */
export function imageProxyUrl(url: string): string {
  const base = getApiBase() || ''
  const params = new URLSearchParams({ url, ...( _token ? { token: _token } : {}) })
  return `${base}/api/proxy/image?${params.toString()}`
}

// 首屏预取：有令牌就先换一张文件票，媒体渲染时直接走票据，不必先踩一次降级
if (_token) void resetMediaTickets()

/** Download a non-JSON API/file response with the current local token. */
export async function downloadApiFile(path: string, filename?: string, onProgress?: (message: string) => void): Promise<string> {
  const saveHandle = await requestBrowserSave(filename || 'download')
  onProgress?.('正在获取文件…')
  const access = fileAccess(path, getApiBase(), _token, true)
  let response: Response
  try {
    response = await fetch(access.url, { headers: access.headers, signal: AbortSignal.timeout(180000) })
  } catch (error) {
    // 远程生成物通常不开放 CORS，fetch 会在浏览器侧直接失败。此时仍把
    // 原文件交给浏览器/客户端打开，并记录“已发起”，否则用户既拿不到文件也看不到下载中心记录。
    const external = /^https?:\/\//i.test(access.url) && (typeof location === 'undefined' || new URL(access.url, location.href).origin !== location.origin)
    // A navigation fallback cannot carry authentication headers. Never report
    // a protected workspace download as started when its authenticated fetch failed.
    if (saveHandle || !external || access.headers.Authorization || typeof document === 'undefined') throw error
    const resolvedName = filename || 'download'
    const link = document.createElement('a')
    link.href = access.url
    link.download = resolvedName
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    link.remove()
    const recordDownload = rememberDownload
    recordDownload({ name: resolvedName, url: path, size: 0, sourcePath: path, createdAt: new Date().toISOString(), status: 'started', error: String((error as any)?.message || '远程文件由浏览器打开保存') })
    onProgress?.('已发起浏览器下载；若未自动保存，请在打开的原文件页面选择保存')
    return '已发起下载；若未自动保存，请在打开的原文件页面选择保存'
  }
  if (!response.ok) {
    if (response.status === 401) { try { window.dispatchEvent(new Event('pi-unauthorized')) } catch {} }
    const data = await response.json().catch(() => null)
    throw new Error(data?.error || (response.status === 404 ? '原文件已不存在，请重新生成或从资产库查找' : `下载失败（HTTP ${response.status}）`))
  }
  const blob = await response.blob()
  const disposition = response.headers.get('content-disposition') || ''
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  const plain = disposition.match(/filename="?([^";]+)"?/i)?.[1]
  const resolvedName = filename || (encoded ? decodeURIComponent(encoded) : plain) || 'download'
  if (!blob.size) throw new Error('文件为空，请重新生成')
  if (saveHandle) {
    onProgress?.('正在写入所选位置…')
    await writeBrowserSave(saveHandle, blob)
    const recordSavedFile = rememberDownload
    recordSavedFile({ name: resolvedName, url: path, size: blob.size, sourcePath: path, createdAt: new Date().toISOString(), status: 'saved', location: '所选位置' })
    return '已保存到所选位置'
  }
  onProgress?.('文件已就绪，正在打开保存位置…')
  const nativeSave = await saveNativeDownload(blob, resolvedName)
  if (nativeSave) {
    rememberDownload({ name: resolvedName, url: path, size: blob.size, sourcePath: path, createdAt: new Date().toISOString(), status: 'saved', ...nativeSave })
    return `已保存到${nativeSave.location}`
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = resolvedName
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
  rememberDownload({ name: resolvedName, url: path, size: blob.size, sourcePath: path, createdAt: new Date().toISOString(), status: 'started' })
  return '已交给浏览器下载；若未弹出，请点击“打开原文件保存”'
}

const TIMEOUT = 30000

// 2026-11-20 手机直连：安卓壳验证过的局域网/Tailscale 地址（几毫秒），没有就走域名（隧道 1~2 秒）。
// 只用于普通请求；直连连不上（不是 HTTP 错误）就作废这条路、立刻改走域名重发一次。
type DirectBridge = { directBase?: () => string; directFailed?: () => void }
const directBridge = (): DirectBridge | undefined => (globalThis as { YuanshuPush?: DirectBridge }).YuanshuPush
function directBase(path: string): string {
  if (/^https?:\/\//i.test(path) || !getApiBase()) return ''
  try { return (directBridge()?.directBase?.() || '').replace(/\/+$/, '') } catch { return '' }
}
async function fetchViaDirect(path: string, init: RequestInit): Promise<Response> {
  const originalBase = getApiBase()
  const direct = directBase(path)
  if (!direct) return fetch(apiUrl(path), init)
  try {
    return await fetch(`${direct}/${path.replace(/^\/+/, '')}`, init)
  } catch (e: any) {
    if (e?.name === 'AbortError' || init.signal?.aborted) throw e
    try { directBridge()?.directFailed?.() } catch {}
    // A lost acknowledgement does not mean the server failed to start this job.
    if (init.method === 'POST' && path === '/api/runs') throw e
    if (init.method === 'POST' && path.startsWith('/api/image-batches')) throw e
    if (init.method === 'POST' && path === '/api/runs/supplement') throw e
    if (path.startsWith('/api/runs/') && (originalBase !== getApiBase() ||
        new Headers(init.headers).get('Authorization') !== 'Bearer ' + getToken())) throw e
    if (init.method === 'POST' && (path === '/api/image' || path === '/api/theme-packs')) {
      throw new Error('直连中断，请先检查资产库或主题库，确认结果后再操作')
    }
    return fetch(apiUrl(path), init)
  }
}

export async function api<T = any>(path: string, opts: any = {}): Promise<T> {
  const sentToken = _token
  const headers: any = { ...(opts.headers || {}), Authorization: `Bearer ${sentToken}` }
  if (opts.body && typeof opts.body === 'object') {
    headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(opts.body)
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(new Error('请求超时')), opts.timeoutMs || TIMEOUT)
  try {
    const r = await fetchViaDirect(path, { ...opts, headers, signal: opts.signal || ctrl.signal })
    const ct = r.headers.get('content-type') || ''
    const data = ct.includes('json') ? await r.json() : null
    if (!r.ok) {
      // 401 = 令牌失效/无效：广播全局事件，store 踢回登录页（消除“幽灵登录态”）
      // 只在令牌没变时才踢：向导改令牌后，旧令牌发出的在途请求回来的 401 不能把新登录踢掉
      if (r.status === 401 && sentToken === _token) { try { window.dispatchEvent(new Event('pi-unauthorized')) } catch {} }
      // error 可能是字符串或对象（如 code/run 的 {kind, message}）——统一转成可读字符串
      let emsg: string
      if (data && typeof data.error === 'string') emsg = data.error
      else if (data && data.error && typeof data.error === 'object') emsg = (data.error.message ? `[${data.error.kind || 'error'}] ` : '') + (data.error.message || JSON.stringify(data.error))
      else if (r.status === 524) emsg = '网关等不及出片（524）。请短轮询任务，不要一条请求干等。'
      else emsg = `HTTP ${r.status}`
      const err = new Error(emsg); (err as any).status = r.status; throw err
    }
    return data as T
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('请求超时')
    throw e
  } finally { clearTimeout(timer) }
}

// ── 端点封装 ──
export const ModelsApi = {
  list: () => api<{ models: Model[]; current: { provider: string; id: string } | null; autoDefault?: boolean; cwd: string; tools: string[] }>('/api/models'),
}
export const SessionsApi = {
  list: () => api<{ sessions: Session[] }>('/api/sessions'),
  create: (name?: string) => api<{ id: string; name: string }>('/api/sessions', { method: 'POST', body: { name } }),
  branchSession: (sid: string, entryId: string, name?: string) => api<{ id: string; name: string; sourceSessionId: string; sourceEntryId: string }>(`/api/sessions/${encodeURIComponent(sid)}/branch-session`, { method: 'POST', body: { entryId, name } }),
  messages: (sid: string, opts?: { leafId?: string | null; tail?: number }) => {
    const q = new URLSearchParams()
    if (opts?.leafId) q.set('leafId', opts.leafId)
    if (opts?.tail != null) q.set('tail', String(opts.tail))
    const qs = q.toString()
    return api<SessionMessages>(`/api/sessions/${encodeURIComponent(sid)}/messages${qs ? `?${qs}` : ''}`)
  },
  rename: (sid: string, name: string) => api<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(sid)}/rename`, { method: 'POST', body: { name } }),
  remove: (sid: string) => api<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(sid)}`, { method: 'DELETE' }),
  pin: (sid: string, pinned: boolean) => api<{ ok: boolean; pinned: boolean }>('/api/sessions/db/meta', { method: 'PATCH', body: { id: sid, pinned } }),
  stats: (sid: string) => api<any>(`/api/sessions/${encodeURIComponent(sid)}/stats`),
  export: (sid: string, format = 'html') => `/api/sessions/${encodeURIComponent(sid)}/export?format=${encodeURIComponent(format)}`,
}

export const StoryApi = {
  listProjects: () => api<{ projects: StoryProject[] }>('/api/story/projects'),
  createProject: (body: { title: string; logline?: string }) => api<{ project: StoryProject }>('/api/story/projects', { method: 'POST', body }),
  getProject: (id: string) => api<{ project: StoryProject }>(`/api/story/projects/${encodeURIComponent(id)}`),
  patchProject: (id: string, body: Partial<StoryProject>) => api<{ project: StoryProject }>(`/api/story/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  // 删项目：服务端会先留一份副本到 story-projects/.trash/；产物文件默认不动，
  // deleteFiles=true 时才清，且只清"没有被别的项目引用"的
  deleteProject: (id: string, body: { deleteFiles?: boolean } = {}) => api<{ deletedProjectId: string; title: string; trashCopy: string; files: { url: string; deleted: boolean; reason?: string }[]; fileDeleted: number; fileKept: number; note: string }>(`/api/story/projects/${encodeURIComponent(id)}`, { method: 'DELETE', body, timeoutMs: 300000 }),
  previewRun: (id: string, body: { sceneId: string; beatId: string; kind: StoryGenerationRun['kind']; model: StoryGenerationRun['model']; params?: Record<string, unknown>; seed?: number; variants?: number; negative?: string; inputAssets?: StoryGenerationRun['inputAssets'] }) => api<{ project: StoryProject; run: StoryGenerationRun; context: { prompt: string; referenceIds: string[] }; timeline?: StoryLineTimeline; plan?: StoryPlanStep[] }>(`/api/story/projects/${encodeURIComponent(id)}/run-preview`, { method: 'POST', body }),
  run: (id: string, body: { sceneId: string; beatId: string; kind: StoryGenerationRun['kind']; model?: StoryGenerationRun['model']; params?: Record<string, unknown>; seed?: number; variants?: number; negative?: string; reference?: { images: number; prefer: string }; inputAssets?: StoryGenerationRun['inputAssets'] }) => api<{ project: StoryProject; run: StoryGenerationRun; runs?: StoryGenerationRun[]; context: { prompt: string; referenceIds: string[] }; plan?: StoryPlanStep[]; pollWindowMs?: number }>(`/api/story/projects/${encodeURIComponent(id)}/run`, { method: 'POST', body, timeoutMs: 240000 }),
  // 收尾一次：查上游任务号（视频是异步的，创建与收尾必须分开）
  checkRun: (id: string, body: { sceneId: string; runId: string }) => api<{ project: StoryProject; run: StoryGenerationRun; status: string; settled: boolean; upstream?: string; waitedMs?: number }>(`/api/story/projects/${encodeURIComponent(id)}/run-check`, { method: 'POST', body, timeoutMs: 60000 }),
  // 一次收尾多个运行：批量生成挂着 N 个视频任务号，逐个查就是 N 个请求 + N 轮上游问答。
  // 合并成一次（一次读盘、一次写盘），也不容易撞限流。
  checkRuns: (id: string, body: { runIds: string[] }) => api<{ project: StoryProject; results: { runId: string; sceneId: string; kind?: string; status: string; settled: boolean; upstream?: string; waitedMs?: number; degradation?: string[] }[]; pending: string[]; missing: string[] }>(`/api/story/projects/${encodeURIComponent(id)}/run-check-many`, { method: 'POST', body, timeoutMs: 120000 }),
  assist: (id: string, idea: string, model?: { provider: string; id: string }) => api<{ assist: any; model: { provider: string; id: string } }>(`/api/story/projects/${encodeURIComponent(id)}/assist`, { method: 'POST', body: { idea, model }, timeoutMs: 100000 }),
  // 角色定妆照：生成后写回 bible.characters[].refImage，后续画面/视频会把它当作真实参考图注入
  portrait: (id: string, body: { characterId?: string; lookId?: string; lookName?: string; model?: { provider: string; id: string }; size?: string }) => api<{ project: StoryProject; character?: { id: string; name?: string; refImage?: string; looks?: { id?: string; name?: string; refImage?: string }[] }; look?: { id?: string; name?: string; refImage?: string }; image?: string; status?: string; error?: string }>(`/api/story/projects/${encodeURIComponent(id)}/portrait`, { method: 'POST', body, timeoutMs: 200000 }),
  // 参考图资产（角色定妆照 / 场景参考图 / 道具参考图）共用一条通路——对手都在解决"场景漂移"，
  // 我们此前只有角色有参考图。
  assetRef: (id: string, body: { assetType: 'character' | 'location' | 'prop'; assetId?: string; model?: { provider: string; id: string }; size?: string }) => api<{ project: StoryProject; asset?: { id: string; name?: string; refImage?: string }; assetType?: string; image?: string; status?: string; error?: string }>(`/api/story/projects/${encodeURIComponent(id)}/asset-ref`, { method: 'POST', body, timeoutMs: 200000 }),
  // 连续性体检：只读，把"这次生成能不能保住人物一致性"的条件提前摊开
  lint: (id: string, body: { kind?: StoryGenerationRun['kind']; capabilities?: Record<string, unknown> | null } = {}) => api<{ issues: { level: 'warn' | 'info'; code: string; message: string }[]; summary: { characters: number; portraits: number; scenes: number; beats: number; level: 'ok' | 'info' | 'warn' } }>(`/api/story/projects/${encodeURIComponent(id)}/lint`, { method: 'POST', body }),
  // 一键分镜：从梗概一次生成整场分镜表并追加进项目（自动串继承链）
  storyboard: (id: string, body: { idea?: string; count?: number; model?: { provider: string; id: string } }) => api<{ project: StoryProject; beatCount: number; sceneCount: number; characters?: number; characterNames?: string[] }>(`/api/story/projects/${encodeURIComponent(id)}/storyboard`, { method: 'POST', body, timeoutMs: 120000 }),
  // 成片合成：按分镜顺序把成功的视频片段拼成长片，并把这一版写回 project.films。
  // 传 clips 就按你挑的版本与顺序拼（同一段生成过好几版镜头时用得上）；不传就退回"每段取最新成功"。
  film: (id: string, body: { clips?: { beatId: string; runId: string }[] } = {}) => api<{ project: StoryProject; film: StoryFilm; url: string; clipCount: number; method: string; beatIds: string[]; skipped?: { beatId: string; runId: string; reason: string }[]; localized?: { beatId: string; runId: string; from: string; url: string }[] }>(`/api/story/projects/${encodeURIComponent(id)}/film`, { method: 'POST', body, timeoutMs: 900000 }),
  // 合成前的候选清单（只读）：哪几段能进片子、各自有哪些版本
  // 合成前的候选清单（只读）：哪几段能进片子、各自有哪些版本。durations=true 时顺带探每一版时长
  // （服务端要 spawn ffprobe，所以只在时间轴要报"总时长"时才带上）。
  filmPlan: (id: string, opts: { durations?: boolean } = {}) => api<StoryTimelinePlan>(`/api/story/projects/${encodeURIComponent(id)}/film-plan${opts.durations ? '?durations=1' : ''}`),
  // 删掉某一版产出：记录必删，文件只在没有别处引用时才删
  deleteRun: (id: string, body: { sceneId: string; runId: string; force?: boolean; keepFiles?: boolean }) => api<StoryRunDeleteResult>(`/api/story/projects/${encodeURIComponent(id)}/run-delete`, { method: 'POST', body }),
  // 把某一版还挂在外站的产物下载到本地（只补下载，不重新生成——省钱也保住同一个产物）
  localizeRun: (id: string, body: { sceneId: string; runId: string }) => api<{ project: StoryProject; run: StoryGenerationRun; results: { url: string; ok: boolean; alreadyLocal?: boolean; saved?: string; reason?: string }[]; localized: number; failed: number }>(`/api/story/projects/${encodeURIComponent(id)}/run-localize`, { method: 'POST', body, timeoutMs: 180000 }),
  // 全项目补下载：参考图（定妆照/场景/道具）与每一次生成的产出，一次把外站的东西拉到本地
  localize: (id: string, body: { scope?: 'refs' | 'runs' | 'all' } = {}) => api<{ project: StoryProject; scope: string; localized: number; failed: number; items: { kind: 'ref' | 'run'; label?: string; assetType?: string; itemId?: string; runId?: string; assetId?: string; from: string; ok: boolean; url?: string; alreadyLocal?: boolean; reason?: string }[]; skipped: { what: string; reason: string }[] }>(`/api/story/projects/${encodeURIComponent(id)}/localize`, { method: 'POST', body, timeoutMs: 600000 }),
  // 生成配方：调好的生成设置，可存/套用/导出/导入（跨项目共用）
  recipes: () => api<{ recipes: StoryRecipe[] }>('/api/story/recipes'),
  // 分集：短剧/系列内容的组织单位（场用 episodeId 归属；删集只解绑不删场）
  episodes: (id: string) => api<{ episodes: StoryEpisode[]; groups: StoryEpisodeGroup[]; unassigned: number }>(`/api/story/projects/${encodeURIComponent(id)}/episodes`),
  addEpisode: (id: string, body: { title?: string; summary?: string; targetSeconds?: number }) => api<{ project: StoryProject; episode: StoryEpisode }>(`/api/story/projects/${encodeURIComponent(id)}/episodes`, { method: 'POST', body }),
  updateEpisode: (id: string, body: { episodeId: string; title?: string; summary?: string; no?: number; targetSeconds?: number }) => api<{ project: StoryProject; episodes: StoryEpisode[] }>(`/api/story/projects/${encodeURIComponent(id)}/episodes`, { method: 'PATCH', body }),
  removeEpisode: (id: string, body: { episodeId: string }) => api<{ project: StoryProject; unassigned: number }>(`/api/story/projects/${encodeURIComponent(id)}/episodes/remove`, { method: 'POST', body }),
  assignScene: (id: string, body: { sceneId: string; episodeId?: string }) => api<{ project: StoryProject }>(`/api/story/projects/${encodeURIComponent(id)}/scene-assign`, { method: 'POST', body }),
  // 原著改编：小说原文（粘贴）或小说工坊的章节 → 分集大纲（集+场+段）一次落进项目。
  // preview=true 只读书、只报字数，不调模型：先看清要花多少钱再决定。
  adapt: (id: string, body: { sourceText?: string; bookId?: string; chapterFiles?: string[]; episodes?: number; secondsPerEpisode?: number; idea?: string; preview?: boolean; model?: { provider: string; id: string } }) => api<StoryAdaptResult>(`/api/story/projects/${encodeURIComponent(id)}/adapt`, { method: 'POST', body, timeoutMs: 300000 }),
  // 创作方法包（Skill）：跨项目共用的"怎么做"，与配方（工艺参数）刻意分开
  methods: () => api<{ methods: StoryMethod[] }>('/api/story/methods'),
  saveMethod: (body: Partial<StoryMethod> & { name: string }) => api<{ method: StoryMethod; methods: StoryMethod[] }>('/api/story/methods', { method: 'POST', body }),
  deleteMethod: (id: string) => api<{ ok: boolean; methods: StoryMethod[] }>(`/api/story/methods/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  captureMethod: (id: string, body: { name?: string }) => api<{ method: StoryMethod; methods: StoryMethod[]; capturedFrom: { id: string; title: string } }>(`/api/story/projects/${encodeURIComponent(id)}/method-capture`, { method: 'POST', body }),
  applyMethod: (id: string, body: { methodId: string }) => api<{ project: StoryProject; method: StoryMethod | null; applied: { episodes: number; style: boolean } }>(`/api/story/projects/${encodeURIComponent(id)}/method`, { method: 'POST', body }),
  // ── 台词与深度构思 ──
  // 台词体检：纯机检（语速/时长/拆镜），不花模型钱
  dialogueAudit: (id: string, body: { sceneId?: string } = {}) => api<StoryDialogueAuditResult>(`/api/story/projects/${encodeURIComponent(id)}/dialogue-audit`, { method: 'POST', body }),
  // 台词诊断与重构：出草稿不落盘（每条改写要给 ≥3 条维度依据）
  dialogueDoctor: (id: string, body: { sceneId?: string; model?: { provider: string; id: string } }) => api<StoryDialogueDoctorResult>(`/api/story/projects/${encodeURIComponent(id)}/dialogue-doctor`, { method: 'POST', body, timeoutMs: 180000 }),
  // 深度构思：情绪契约 / 人物四件套 / 矛盾单元 / 分集地图 / 因果节拍 / 四账台账（草稿）
  storyEngine: (id: string, body: { idea?: string; episodes?: number; episodesPerUnit?: number; model?: { provider: string; id: string } }) => api<{ project: StoryProject; engine: StoryCraftEngine; audit: StoryCraftAudit; model: { provider: string; id: string }; retried?: boolean }>(`/api/story/projects/${encodeURIComponent(id)}/story-engine`, { method: 'POST', body, timeoutMs: 240000 }),
  saveCraft: (id: string, body: { craft: StoryCraftEngine }) => api<{ project: StoryProject; audit: StoryCraftAudit }>(`/api/story/projects/${encodeURIComponent(id)}/craft`, { method: 'POST', body, timeoutMs: 60000 }),
  // 构思体检（只读）：已保存的构思也要能随时体检
  craftAudit: (id: string, body: { plannedEpisodes?: number } = {}) => api<{ audit: StoryCraftAudit; plannedEpisodes: number; hasCraft: boolean }>(`/api/story/projects/${encodeURIComponent(id)}/craft-audit`, { method: 'POST', body, timeoutMs: 30000 }),
  applyEpisodeMap: (id: string, body: { episodeMap?: StoryCraftEngine['episodeMap'] } = {}) => api<{ project: StoryProject; created: StoryEpisode[]; skipped: number }>(`/api/story/projects/${encodeURIComponent(id)}/episode-map`, { method: 'POST', body, timeoutMs: 60000 }),
  // 剧本要素与导出（Laper 的地基：能出图出片，还要能拿出一个能给人看的剧本文件）
  scriptStats: (id: string) => api<{ scenes: number; actions: number; dialogueLines: number; transitions: number; speakers: string[] }>(`/api/story/projects/${encodeURIComponent(id)}/script-stats`),
  exportScript: (id: string, body: { format: string }) => api<{ format: string; ext: string; mime: string; body: string; filename: string; stats: { scenes: number; dialogueLines: number; speakers: string[] } }>(`/api/story/projects/${encodeURIComponent(id)}/script-export`, { method: 'POST', body }),
  // 与角色对台词（Playground）：检验台词像不像这个人
  playground: (id: string, body: { sceneId: string; beatId: string; characterId?: string; message: string }) => api<{ project: StoryProject; reply: string; character: { id: string; name: string }; turns: { role: string; text: string }[] }>(`/api/story/projects/${encodeURIComponent(id)}/playground`, { method: 'POST', body, timeoutMs: 90000 }),
  playgroundClear: (id: string, body: { sceneId: string; beatId: string }) => api<{ project: StoryProject }>(`/api/story/projects/${encodeURIComponent(id)}/playground-clear`, { method: 'POST', body }),
  saveRecipe: (body: Partial<StoryRecipe> & { name: string }) => api<{ recipe: StoryRecipe; recipes: StoryRecipe[] }>('/api/story/recipes', { method: 'POST', body }),
  deleteRecipe: (id: string) => api<{ ok: boolean; recipes: StoryRecipe[] }>(`/api/story/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  exportRecipes: () => api<{ format: string; version: number; exportedAt: string; recipes: StoryRecipe[] }>('/api/story/recipes/export'),
  importRecipes: (payload: unknown) => api<{ added: number; updated: number; skipped: { name: string; reason: string }[]; recipes: StoryRecipe[] }>('/api/story/recipes/import', { method: 'POST', body: payload }),
}
export const MessagesApi = {
  add: (sid: string, text: string) => api<{ ok: boolean; id: string }>(`/api/sessions/${encodeURIComponent(sid)}/messages`, { method: 'POST', body: { text } }),
}
export interface RunInfo {
  pauseReason?: string
  pauseMessage?: string
  id: string
  sessionId: string
  status: RunStatus
  lastSeq: number
  [key: string]: any
}

/** 轻量运行态：只回答"完没完、到第几号事件、多久没动"，不读事件流。 */
export interface RunStateView {
  runId: string
  sessionId: string | null
  status: RunStatus | null
  phase: string | null
  done: boolean
  resumable: boolean
  lastSeq: number
  updatedAt: string | null
  idleMs: number | null
}

export const RunsApi = {
  supplement: (body: object) => api<unknown>('/api/runs/supplement', { method: 'POST', body }),
  supplementReceipt: (body: object) => api<unknown>('/api/runs/supplement/receipt', { method: 'POST', body, timeoutMs: 12000 }),
  receipt: (body: object) => api<unknown>('/api/runs/receipt', {
    method: 'POST', body: { ...body, stream: true }, timeoutMs: 12_000,
  }),
  create: (body: any) => api<{ runId: string; sessionId: string; status: RunStatus; lastSeq: number; control?: string }>('/api/runs', {
    method: 'POST', body: { ...body, stream: true }, timeoutMs: 30_000,
  }),
  get: (runId: string) => api<RunInfo>(`/api/runs/${encodeURIComponent(runId)}`),
  // 2026-10-25：轻量状态。RunsApi.get 会把整条事件流读出来做摘要与解释；刷新页面时
  // 客户端只需要"完没完、从哪个序号接"。state 是常数代价，可以放心轮询。
  state: (runId: string) => api<RunStateView>(`/api/runs/${encodeURIComponent(runId)}/state`),
  resume: (runId: string) => api<RunInfo>(`/api/runs/${encodeURIComponent(runId)}/resume`, { method: 'POST' }),
  stop: (runId: string) => api<RunInfo>(`/api/runs/${encodeURIComponent(runId)}/stop`, { method: 'POST' }),
  steer: (runId: string, message: string) => api<RunInfo>(`/api/runs/${encodeURIComponent(runId)}/steer`, {
    method: 'POST', body: { message },
  }),
  disableRecovery: (runId: string) => api<RunInfo>(`/api/runs/${encodeURIComponent(runId)}/recovery/disable`, { method: 'POST' }),
  stream: (
    runId: string,
    after: number,
    onEvent: (event: RunEvent) => void,
    onError?: (error: Error) => void,
    onEnd?: () => void,
  ) => {
    let closed = false
    let cursor = after
    let ctrl: AbortController | null = null
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    const connect = async () => {
      if (closed) return
      ctrl = new AbortController()
      try {
        const response = await fetch(apiUrl(`/api/runs/${encodeURIComponent(runId)}/events?after=${cursor}`), {
          headers: { Authorization: `Bearer ${_token}`, 'Last-Event-ID': String(cursor) },
          signal: ctrl.signal,
        })
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        while (!closed) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const parsed = parseSseBlocks(buffer)
          buffer = parsed.rest
          for (const event of parsed.events) {
            if (event.seq <= cursor) continue
            cursor = event.seq
            onEvent(event)
          }
        }
        if (!closed) onEnd?.()
      } catch (error: any) {
        if (closed || error?.name === 'AbortError') return
        onError?.(error instanceof Error ? error : new Error(String(error)))
      }
      if (!closed && !retryTimer) {
        retryTimer = setTimeout(() => { retryTimer = null; connect() }, 1500)
      }
    }

    connect()
    return () => {
      closed = true
      if (retryTimer) clearTimeout(retryTimer)
      ctrl?.abort()
    }
  },
}

// 全局主动通知订阅（长任务做完 / 智能体主动汇报）。不绑定会话：没人盯着的会话做完了也能收到。
// 首次连接不带游标 = 只收以后的；断线重连带上已收到的 seq，服务端补发期间错过的。
export interface ServerNotice { id: string; seq: number; kind: string; title: string; body: string; sessionId: string; key: string; ts: number; workspace?: string; replay?: boolean; historyFailed?: boolean }
export function streamNotifications(onNotice: (n: ServerNotice) => void): () => void {
  let closed = false
  let cursor: number | null = null
  let ctrl: AbortController | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  const connect = async () => {
    if (closed) return
    ctrl = new AbortController()
    try {
      const response = await fetch(apiUrl(`/api/notify/stream${cursor === null ? '' : `?after=${cursor}`}`), {
        headers: { Authorization: `Bearer ${_token}` }, signal: ctrl.signal,
      })
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (!closed) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.replace(/\r\n/g, '\n').split('\n\n')
        buffer = blocks.pop() || ''
        for (const block of blocks) {
          let type = 'message'
          const data: string[] = []
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) type = line.slice(6).trim()
            else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
          }
          if (!data.length) continue
          try {
            const payload = JSON.parse(data.join('\n'))
            if (type === 'subscribed' && Number.isInteger(payload.lastSeq)) {
              cursor = payload.lastSeq
              window.dispatchEvent(new Event('yuanshu-dynamics-refresh'))
            }
            else if (type === 'notify' && Number.isInteger(payload.seq)) { cursor = Math.max(cursor ?? 0, payload.seq); onNotice(payload) }
          } catch {}
        }
      }
    } catch (error: any) {
      if (closed || error?.name === 'AbortError') return
    }
    if (!closed && !retryTimer) retryTimer = setTimeout(() => { retryTimer = null; connect() }, 5000)
  }
  connect()
  return () => { closed = true; if (retryTimer) clearTimeout(retryTimer); ctrl?.abort() }
}

// 会话实时订阅（SSE，多端同步）。使用 fetch 是因为 EventSource 不能设置 Authorization 头。
export function streamSession(sid: string, after = 0, onEvent: (ev: any) => void, onError?: () => void): () => void {
  let closed = false
  let cursor = after
  let ctrl: AbortController | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  const connect = async () => {
    if (closed) return
    ctrl = new AbortController()
    try {
      const response = await fetch(apiUrl(`/api/sessions/${encodeURIComponent(sid)}/stream?after=${cursor}`), {
        headers: { Authorization: `Bearer ${_token}`, 'Last-Event-ID': String(cursor) },
        signal: ctrl.signal,
      })
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (!closed) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.replace(/\r\n/g, '\n').split('\n\n')
        buffer = blocks.pop() || ''
        for (const block of blocks) {
          if (!block || block.startsWith(':')) continue
          let eventType = 'message'
          const dataLines: string[] = []
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim()
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
          }
          if (!dataLines.length || !['message', 'subscribed', 'session_updated', 'confirm'].includes(eventType)) continue
          try {
            const event = JSON.parse(dataLines.join('\n'))
            if (event && typeof event === 'object') {
              if (Number.isInteger(event.seq)) cursor = Math.max(cursor, event.seq)
              if (eventType === 'subscribed' && Number.isInteger(event.lastSeq)) cursor = Math.max(cursor, event.lastSeq)
              onEvent(event)
            }
          } catch {}
        }
      }
      if (!closed) onError?.()
    } catch (error: any) {
      if (closed || error?.name === 'AbortError') return
      onError?.()
    }
    if (!closed && !retryTimer) {
      retryTimer = setTimeout(() => { retryTimer = null; connect() }, 5000)
    }
  }
  connect()
  return () => { closed = true; if (retryTimer) clearTimeout(retryTimer); ctrl?.abort() }
}

// ── 语音转文字（录音 → 文本，后端走 mimo-v2.5-asr 免费通道）──
export const AsrApi = {
  transcribe: (data: string, format: string) =>
    api<{ text: string; model: string }>("/api/asr", { method: "POST", body: { data, format }, timeoutMs: 130000 }),
}
// 情绪快照（服务端 VAD 情绪引擎；返回裸快照，SSE emotion 事件则包在 {state} 里）
export const EmotionApi = {
  display: () => api<import('./lib/emotion-snapshot.mjs').EmotionSnapshot>('/api/companion/emotion'),
  get: (sid?: string) => api<any>(`/api/emotion${sid ? `?session=${encodeURIComponent(sid)}` : ''}`),
  tide: () => api<{ tide: any[] }>('/api/emotion/tide'),
  feelings: () => api<{ feelings: any[] }>('/api/emotion/feelings'),
}
// 全局执行状态：哪些会话的 agent 正在跑（状态灯轮询，含后台/他端发起）
export const AgentStatusApi = {
  get: () => api<{ busy: { id: string; since: number | null }[]; anyBusy: boolean }>('/api/agent-status'),
}

// 小语活动事件流（对标 vanilla 活动面板）
export interface AgentEvent { id?: string; source?: string; runId?: string; sessionId?: string; type: string; ts: string | number; data?: { tool?: string; text?: string; [k: string]: unknown } }
export const AgentEventsApi = {
  get: () => api<{ events: AgentEvent[]; activeCount?: number }>('/api/agent/events'),
}

// ── 危险操作确认（dsh user-approval seam）：后端弹确认事件 → 前端回传结果 ──
export interface PendingConfirmation {
  id: string; sessionId: string; toolName: string; kind: string; localOnly: boolean
  canApprove: boolean; src: string; reason: string; expiresAt: number
}
export const ConfirmApi = {
  pending: () => api<{ ok: boolean; items: PendingConfirmation[] }>('/api/agent/pending'),
  answer: (sessionId: string, id: string, ok: boolean) =>
    api<{ ok: boolean; outcome: string }>('/api/agent/confirm', { method: 'POST', body: { sessionId, id, ok }, timeoutMs: 8000 }),
}

// ── 灵犀：双向灵感池（user/xiaoyu 分源记录）──
export interface LingXiEntry {
  id: string
  source: LingXiSource
  text: string
  status: 'new' | 'adopted' | 'converted' | 'archived'
  target?: 'skill' | 'capability' | 'project' | 'memory'
  artifact?: string
  note: string
  ts: string
}
export type LingXiSource = 'user' | 'xiaoyu'
export const LingXiApi = {
  list: (filter?: { source?: LingXiSource; status?: string }) => {
    const q = new URLSearchParams()
    if (filter?.source) q.set('source', filter.source)
    if (filter?.status) q.set('status', filter.status)
    const qs = q.toString()
    return api<{ entries: LingXiEntry[] }>('/api/lingxi' + (qs ? '?' + qs : ''))
  },
  add: (body: { text: string; source: LingXiSource }) =>
    api<{ ok: boolean; entry: LingXiEntry }>('/api/lingxi', { method: 'POST', body }),
  setStatus: (id: string, status: 'new' | 'adopted' | 'converted' | 'archived', patch?: { note?: string; target?: 'skill' | 'capability' | 'project' | 'memory'; artifact?: string }) =>
    api<{ ok: boolean; entry: LingXiEntry }>(`/api/lingxi/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, ...patch } }),
  remove: (id: string) => api<{ ok: boolean }>(`/api/lingxi/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

// ── 主题偏好跨端同步（08-26：一端更新，各端打开拉取一致）──
export type SelfModel = {
  name: string; called: string; bond?: string; days: number | null; sessions: number
  autonomy: { enabled: boolean; scopes: string[]; closed: string[] }
  boundaries: string[]; inner: string[]; growth: string; updatedAt: string
  section: string; markdown: string; file: string
}
export const SelfApi = { get: () => api<SelfModel>('/api/self') }
export type ThemeAutoPrefs = import('./theme/auto').AutoConfig
export const ThemeApi = {
  get: () => api<{ theme: string; accent: string; wallpaper: string; densities?: Record<string, number>; auto?: ThemeAutoPrefs; immersion?: unknown }>('/api/theme-prefs', { timeoutMs: 20000 }),
  saveScene: (immersion: import('./theme/scene').Scene) =>
    api<{ immersion?: unknown }>('/api/theme-prefs', { method: 'POST', body: { immersion } }),
  save: (theme: string, accent: string, wallpaper?: string, densities?: Record<string, number>) => {
    const body: { theme: string; accent: string; wallpaper?: string; densities?: Record<string, number> } = { theme, accent }
    if (wallpaper !== undefined) body.wallpaper = wallpaper
    if (densities !== undefined) body.densities = densities
    return api<{ theme: string; accent: string; wallpaper: string; densities: Record<string, number> }>('/api/theme-prefs', { method: 'POST', body })
  },
  // 2026-11-17 自动深色：只送 auto，不动 theme/accent（服务端按 prev 保留）
  saveAuto: (auto: ThemeAutoPrefs) =>
    api<{ ok: boolean; auto?: ThemeAutoPrefs }>('/api/theme-prefs', { method: 'POST', body: { auto: { windows: [], ...auto } } }),
}

// ── 全局创作配色卡（2026-09-16）：选一套，所有出图/出片入口都按它写「色调」──
// 与主题偏好分开：主题管界面，这张卡管画面。项目要单独覆盖走 story 的 colorCardId。
export const ColorApi = {
  get: () => api<{ colorCardId: string }>('/api/color-prefs', { timeoutMs: 2500 }),
  save: (colorCardId: string) => api<{ colorCardId: string }>('/api/color-prefs', { method: 'POST', body: { colorCardId } }),
}

// ── 出图（自动落盘生成物/图片/日期，资产库联动）──
export const MediaApi = {
  image: (body: { provider: string; modelId: string; prompt: string; size?: string }) =>
    api<{ image?: string; error?: string }>('/api/image', { method: 'POST', body, timeoutMs: 190000 }),
  video: (body: { provider: string; modelId: string; prompt?: string; seconds?: string; size?: string; aspect_ratio?: string; mode?: string; task_id?: string }) =>
    api<{ video?: string; error?: string; task_id?: string; status?: string }>('/api/media', { method: 'POST', body, timeoutMs: 70000 }),
}

// ── 专项工作台（SSE 长任务：PPT/小说生成，事件 note/delta/file/done/error）──
export const WorkshopApi = {
  // 作品集（扫描式：workshop-out 落盘即收录）
  galleryList: () => api<{ items: { id: string; kind: 'deck' | 'pptx'; dir: string; title: string; pages: number; themeKey: string; ts: number; cover: string }[] }>('/api/gallery'),
  galleryDeckUrl: (dir: string, file: string) => `/api/gallery/page?dir=${encodeURIComponent(dir)}&file=${encodeURIComponent(file)}`,
  galleryDeck: (dir: string) => api<{ dir: string; pages: { file: string; title: string; layout: string; html: string }[] }>(`/api/gallery/deck?dir=${encodeURIComponent(dir)}`),
  pptThemes: () => api<{ themes: { key: string; label: string; builtin: boolean }[] }>('/api/workshop/ppt/themes'),
  distillTheme: (body: { url?: string; htmlPath?: string; name?: string }) =>
    api<{ ok: boolean; key: string; label: string; tokens: { bg: string; fg: string; muted: string; accent: string; accent2: string; bgIsDark: boolean } }>('/api/workshop/ppt/distill', { method: 'POST', body, timeoutMs: 30000 }),
  // PPT 大纲编辑后本地重建 .pptx（2026-09-03 设计干预）
  rebuildPptx: (body: { jsonPath: string; slides: { layout: string; title: string; content: string[] }[] }, opts?: any) =>
    api<{ ok: boolean; file: { name: string; path: string; size: number }; slides: unknown[] }>('/api/workshop/pptx/rebuild', { method: 'POST', body, ...opts }),
  pptHistory: () => api<{ entries: { id: string; ts: string; theme: string; pages: number; style: string; file?: { name: string; path: string; size: number }; json?: string }[] }>('/api/workshop/ppt/history'),
  expandPrompt: (body: { kind: 'image' | 'video' | 'html'; idea: string; draft?: string; model?: string }) =>
    api<{ ok?: boolean; prompt?: string; fields?: Record<string, string>; source?: string; error?: string; model?: string; modelName?: string; skills?: string[] }>('/api/workshop/expand-prompt', { method: 'POST', body, timeoutMs: 30000 }),
  // PPT 设计稿模式（HTML 路线，2026-09-03）：SSE 逐页推 HTML，前端 iframe 真渲染
  runHtml: (body: { theme: string; pages: number; themeKey: string; audience?: string; verb?: string }, onEvent: (ev: { type: string; data: any }) => void) =>
    WorkshopApi.runLike('/api/workshop/ppt/html', body, onEvent),
  refinePage: (body: { dir: string; file: string; instruction: string; model?: string }, onEvent: (ev: { type: string; data: any }) => void) =>
    WorkshopApi.runLike('/api/workshop/ppt-html/refine', body, onEvent),
  saveHtmlPage: (body: { file: string; html: string; title?: string }) =>
    api<{ ok: boolean }>('/api/workshop/ppt-html/save', { method: 'POST', body, timeoutMs: 30000 }),
  runLike: (path: string, body: any, onEvent: (ev: { type: string; data: any }) => void) => {
    const ctrl = new AbortController()
    ;(async () => {
      try {
        const r = await fetch(apiUrl(path), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_token}` },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        })
        if (!r.ok || !r.body) {
          let msg = `HTTP ${r.status}`
          try { const j = JSON.parse(await r.text()); if (j?.error) msg = String(j.error) } catch {}
          onEvent({ type: 'error', data: { message: msg } }); return
        }
        const reader = r.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let idx
          while ((idx = buffer.indexOf('\n\n')) >= 0) {
            const chunk = buffer.slice(0, idx); buffer = buffer.slice(idx + 2)
            let evType = 'message'; const dataLines: string[] = []
            for (const line of chunk.split('\n')) {
              if (line.startsWith('event:')) evType = line.slice(6).trim()
              else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
            }
            const evData = dataLines.join('\n')
            if (!evData) continue
            try { onEvent({ type: evType, data: JSON.parse(evData) }) } catch {}
          }
        }
        onEvent({ type: 'done', data: {} })
      } catch (e: any) {
        if (e?.name !== 'AbortError') onEvent({ type: 'error', data: { message: e.message } })
      }
    })()
    return () => ctrl.abort()
  },
  run: (kind: 'ppt' | 'novel', body: any, onEvent: (ev: { type: string; data: any }) => void) => {
    return WorkshopApi.runLike(`/api/workshop/${kind}`, body, onEvent)
  },
}

// ── 小说工坊（书架式：作品沉淀/真相文件/第N章递进）──
export interface NovelBook {
  id: string; title: string; genre: string; protagonist?: string; status?: string; narrator?: string
  chapters: number; createdAt?: string; pipelineReady?: number; pipelineTotal?: number
}
export interface NovelChapter { file: string; no: number; size: number; mtimeMs: number; title?: string; chars?: number }
export interface NovelPipelineNode {
  id: string; phase: string; label: string; kind: string; generate?: boolean; ready: boolean; chars: number
}
function novelSse(path: string, body: object, onEvent: (ev: { type: string; data: any }) => void) {
  const ctrl = new AbortController()
  ;(async () => {
    try {
      const r = await fetch(apiUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${_token}` },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
      if (!r.ok || !r.body) {
        let msg = `HTTP ${r.status}`
        try { const j = JSON.parse(await r.text()); if (j?.error) msg = String(j.error) } catch {}
        onEvent({ type: 'error', data: { message: msg } }); return
      }
      const reader = r.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const chunks = buffer.split('\n\n')
        buffer = chunks.pop() || ''
        for (const chunk of chunks) {
          let ev = '', data = ''
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event:')) ev = line.slice(6).trim()
            else if (line.startsWith('data:')) data += line.slice(5).trim()
          }
          if (ev && data) { try { onEvent({ type: ev, data: JSON.parse(data) }) } catch {} }
        }
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') onEvent({ type: 'error', data: { message: String(e?.message || e) } })
    }
  })()
  return () => ctrl.abort()
}
export const NovelApi = {
  books: () => api<{ books: NovelBook[] }>('/api/novel/books'),
  create: (body: { title: string; genre: string; protagonist?: string; setting?: string; narrator?: string }) =>
    api<{ ok?: boolean; id?: string; error?: string }>('/api/novel/books', { method: 'POST', body }),
  update: (body: { id: string; title?: string; status?: string; genre?: string; protagonist?: string; setting?: string }) =>
    api<{ ok?: boolean; error?: string }>('/api/novel/books', { method: 'PATCH', body }),
  remove: (id: string) =>
    api<{ ok?: boolean; error?: string }>(`/api/novel/books?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  detail: (id: string) =>
    api<{ id: string; meta?: any; chapters: NovelChapter[]; truth?: any; nextCh: number; pipeline?: NovelPipelineNode[]; notes?: string; error?: string }>(`/api/novel/detail?id=${encodeURIComponent(id)}`),
  chapter: (id: string, file: string) =>
    api<{ ok?: boolean; file: string; content: string; error?: string }>(`/api/novel/chapter?id=${encodeURIComponent(id)}&file=${encodeURIComponent(file)}`),
  saveChapter: (body: { id: string; file: string; content: string }) =>
    api<{ ok?: boolean; error?: string }>('/api/novel/chapter', { method: 'POST', body }),
  node: (id: string, node: string) =>
    api<{ ok?: boolean; content: string; error?: string }>(`/api/novel/node?id=${encodeURIComponent(id)}&node=${encodeURIComponent(node)}`),
  saveNode: (body: { id: string; node: string; content: string }) =>
    api<{ ok?: boolean; error?: string }>('/api/novel/node', { method: 'POST', body }),
  export: (id: string) =>
    api<{ ok?: boolean; content: string; chapters?: number; error?: string }>(`/api/novel/export?id=${encodeURIComponent(id)}`),
  write: (body: { id: string; outline?: string; note?: string; model?: string }, onEvent: (ev: { type: string; data: any }) => void) =>
    novelSse('/api/novel/write', body, onEvent),
  advance: (body: { id: string; node: string; note?: string; model?: string }, onEvent: (ev: { type: string; data: any }) => void) =>
    novelSse('/api/novel/advance', body, onEvent),
  revise: (body: { id: string; note?: string; model?: string }, onEvent: (ev: { type: string; data: any }) => void) =>
    novelSse('/api/novel/revise', body, onEvent),
  studio: (body: { id: string; note?: string; model?: string }, onEvent: (ev: { type: string; data: any }) => void) =>
    novelSse('/api/novel/studio', body, onEvent),
  saveNotes: (body: { id: string; notes: string }) =>
    api<{ ok?: boolean; error?: string }>('/api/novel/notes', { method: 'POST', body }),
}

// ── 代码模式（终端面板）──
export interface CodeBinding { name: string; args?: any; description: string }
export const CodeApi = {
  tools: () => api<{ bindings: CodeBinding[]; sdk: string }>('/api/code/tools'),
  run: (program: string, timeoutMs?: number) =>
    api<{ value?: any; logs?: string[]; error?: { kind: string; message: string } }>('/api/code/run', { method: 'POST', body: { program, timeoutMs }, timeoutMs: 130000 }),
}

// ── 应用中心 ──
export interface LearningIntakeStatus {
  candidates: { ok: boolean; count: number; limit?: number; retired?: number; backlog?: number; failed?: number; updatedAt?: string | null; entries: { runId: string; sessionId: string; title: string; at: string }[] }
  collection: { ok?: boolean; at?: string; running?: boolean; reason?: string; scanned?: number; succeeded?: number; failed?: number; skipped?: number; empty?: number; added?: number }
}
export const LearningIntakeApi = {
  status: () => api<LearningIntakeStatus>('/api/learning-intake/status'),
}
export const RefineApi = {
  list: () => api<{ pending: any[]; applied: any[]; rejected: any[] }>('/api/refine/list'),
  status: () => api<{ counts: { pending: number; applied: number; rejected: number }; lastLog?: string | null; experience?: { exists: boolean; count: number; source?: string; updatedAt?: string | null; error?: string; entries: { title: string; preview: string }[] } }>('/api/refine/status'),
  plan: () => api<any>('/api/refine/plan', { method: 'POST', body: {}, timeoutMs: 190000 }),
  approve: (id: string) => api<any>('/api/refine/approve', { method: 'POST', body: { id }, timeoutMs: 60000 }),
  reject: (id: string) => api<any>('/api/refine/reject', { method: 'POST', body: { id } }),
}
export const SkillsApi = {
  list: () => api<{ skills: SkillSummary[]; sources?: Record<string, number>; categories?: Record<string, number>; diagnostics?: (string | {type?: string; message: string; path?: string; collision?: unknown})[] }>('/api/skills'),
}
export const PromptsApi = {
  list: () => api<{ prompts: { name: string; description: string; content: string }[] }>('/api/prompts'),
}
export const ImprovementsApi = {
  list: () => api<{ improvements: any[]; diagnostics?: { total: number; open: number; openImprovements: number; openEvolution: number; openSkillNudge: number; openMemoryNudge: number } }>('/api/improvements'),
  analyze: () => api<{ improvements: any[]; diagnostics?: { total: number; open: number; openImprovements: number; openEvolution: number; openSkillNudge: number; openMemoryNudge: number } }>('/api/improvements/analyze', { method: 'POST' }),
  setStatus: (id: string, status: string) => api<any>(`/api/improvements/${encodeURIComponent(id)}/status`, { method: 'POST', body: { status } }),
}

// 进化引擎（09-03，Hermes GEPA 思想）：反思式提示词进化 + 人工审批红线
export const EvolutionApi = {
  list: () => api<{ proposals: any[] }>('/api/evolution/proposals'),
  propose: (name: string) => api<{ ok?: boolean; id?: string; variants?: number; traces?: number; analysis?: string; error?: string }>('/api/evolution/propose', { method: 'POST', body: { name }, timeoutMs: 180000 }),
  apply: (id: string, variantIndex = 0, review?: { evaluationId: string; comparisons: string[]; note: string }) => api<{ ok?: boolean; backup?: string; error?: string }>('/api/evolution/apply', { method: 'POST', body: { id, variantIndex, review } }),
  dismiss: (id: string) => api<{ ok?: boolean }>('/api/evolution/dismiss', { method: 'POST', body: { id } }),
  evaluate: (id: string) => api<{ ok?: boolean; evaluation?: any; error?: string }>('/api/evolution/evaluate', { method: 'POST', body: { id }, timeoutMs: 300000 }),
}

// 技能自主沉淀（Hermes 闭环）：任务完成后自动评估是否值得沉淀为 SKILL.md
export const SkillNudgeApi = {
  list: () => api<{ nudges: any[] }>('/api/skillnudge/list'),
  apply: (id: string) => api<{ ok?: boolean; path?: string; error?: string }>('/api/skillnudge/apply', { method: 'POST', body: { id } }),
  dismiss: (id: string) => api<{ ok?: boolean }>('/api/skillnudge/dismiss', { method: 'POST', body: { id } }),
}

// 记忆 nudge（情绪→记忆联动）：residue 跨阈值自动提案记忆写入
export const MemoryNudgeApi = {
  list: () => api<{ nudges: any[] }>('/api/memorynudge/list'),
  apply: (id: string) => api<{ ok?: boolean; file?: string; error?: string }>('/api/memorynudge/apply', { method: 'POST', body: { id } }),
  dismiss: (id: string) => api<{ ok?: boolean }>('/api/memorynudge/dismiss', { method: 'POST', body: { id } }),
}

// 跨会话回忆（Hermes FTS5 思想零依赖落地）：bigram 倒排检索 + LLM 综合回答
export const RecallApi = {
  ask: (q: string) => api<{ answer?: string; hits: any[]; error?: string }>('/api/recall/ask', { method: 'POST', body: { q }, timeoutMs: 120000 }),
  search: (q: string) => api<{ q: string; total: number; hits: any[] }>(`/api/recall?q=${encodeURIComponent(q)}`),
  rebuild: () => api<{ ok?: boolean; total: number; rebuilt: number; snippets: number; grams: number }>('/api/recall/rebuild', { method: 'POST', body: {}, timeoutMs: 120000 }),
  stats: () => api<{ sessions: number; snippets: number; grams: number; summaries: number; lastRebuild: string | null }>('/api/recall/stats'),
  summaries: () => api<{ summaries: Record<string, string>; generatedAt: string | null }>('/api/recall/summaries'),
  summarize: () => api<{ ok?: boolean; generated: number; totalKnown: number; error?: string }>('/api/recall/summarize', { method: 'POST', body: {}, timeoutMs: 300000 }),
}
export const MemCompressApi = {
  analyze: () => api<{ total?: number; fresh?: number; old?: number; oldest?: string; worthIt?: boolean; error?: string }>('/api/memcompress/analyze'),
  propose: () => api<{ ok?: boolean; id?: string; beforeCount?: number; archiveCount?: number; error?: string }>('/api/memcompress/propose', { method: 'POST', body: {}, timeoutMs: 180000 }),
  list: () => api<{ proposals: any[] }>('/api/memcompress/list'),
  apply: (id: string) => api<{ ok?: boolean; backup?: string; archiveFile?: string; error?: string }>('/api/memcompress/apply', { method: 'POST', body: { id } }),
  dismiss: (id: string) => api<{ ok?: boolean }>('/api/memcompress/dismiss', { method: 'POST', body: { id } }),
}
// ── 记忆园丁：只报告记忆健康（重复/过时状态/膨胀），不自动写 ──
export const MemoryApi = {
  gardener: () => api<any>('/api/memory-gardener'),
  report: () => api<any>('/api/memory-gardener'),
  markReviewed: (kind: string, key: string, unmark = false) =>
    api<{ ok: boolean }>('/api/memory-gardener/reviewed', { method: 'POST', body: { kind, key, unmark } }),
  dedupe: () => api<{ ok: boolean; removed: number; backup: string | null }>('/api/memory-gardener/dedupe', { method: 'POST' }),
  // 记忆快照：此前只有写入方、没有读取方（98.7MB 攒着却一份都回退不了）
  snapshots: () => api<{ ok: boolean; total: number; items: { id: string; reason: string; timestamp: string; bytes: number }[] }>('/api/memory/snapshots'),
  restoreSnapshot: (id: string) => api<{ ok: boolean; id?: string; reason?: string; error?: string }>('/api/memory/snapshot/restore', { method: 'POST', body: { id } }),
}

// ── 承诺兑现：模型自己许下但没结清的事。结清只能人工给结论，没有自动判定 ──
export interface PromisePending { id: string; text: string; at: string; due: string | null; sessionId: string; agePhrase: string; overdue: boolean }
export interface PromiseClosed { id: string; text: string; at: string; status: 'kept' | 'dropped' | string; evidence: string | null; closedAt: string | null }
export const PromiseApi = {
  list: () => api<{ ok: boolean; pending: PromisePending[]; closed: PromiseClosed[] }>('/api/promises'),
  close: (id: string, status: 'kept' | 'dropped' = 'kept', evidence?: string) =>
    api<{ ok: boolean; id?: string; status?: string; reason?: string }>('/api/promises/close', { method: 'POST', body: { id, status, evidence } }),
}

// ── 跨轮目标：引擎侧有三重闸门（回合上限 / 单轮预约 / 错误即解除）。
// 台前只做"人类给结论"这一侧：武装与结清都只可能来自这里的点击。 ──
export interface GoalItem {
  id: string; objective: string; status: 'paused' | 'active' | 'complete' | 'blocked' | string
  round: number; maxRounds: number; autoAdvance: boolean
  evidence: string | null; blockedReason: string | null; updatedAt: string
}
export const GoalApi = {
  list: () => api<{ ok: boolean; active: GoalItem | null; goals: GoalItem[] }>('/api/goals'),
  create: (objective: string, maxRounds?: number, autoAdvance?: boolean) =>
    api<{ ok: boolean; goal?: GoalItem; reason?: string }>('/api/goals/create', { method: 'POST', body: { objective, maxRounds, autoAdvance } }),
  action: (id: string, action: 'arm' | 'pause' | 'complete' | 'block', extra: { evidence?: string; reason?: string; autoAdvance?: boolean } = {}) =>
    api<{ ok: boolean; goal?: GoalItem; reason?: string }>('/api/goals/action', { method: 'POST', body: { id, action, ...extra } }),
}

// ── 会话级沙箱模式：引擎侧是 append-only 日志 + fold（收紧随时可以、放宽必须给理由）──
export interface SandboxPreset { id: string; mode: string; label: string; desc: string }
export interface SandboxView {
  ok: boolean
  preset: string; mode: string; label: string; desc: string; defaultPreset: string
  presets: SandboxPreset[]
  history: { at: string; preset: string; mode: string; from: string; widening: boolean; origin: string; reason: string | null }[]
}
export const SandboxApi = {
  get: () => api<SandboxView>('/api/sandbox/mode'),
  set: (preset: string, reason?: string, sessionId?: string) =>
    api<{ ok: boolean; reason?: string; view?: SandboxView }>('/api/sandbox/mode', { method: 'POST', body: { preset, reason, sessionId } }),
}

// 全权模式 / 大胆模式（2026-11-24）
export interface FullAuthorityView {
  on: boolean; until: number; remainingMs: number; hours?: number; reason?: string; local?: boolean
  ledger?: { at: string; sessionId: string; toolName: string; reason: string; src: string }[]
}
export const AuthorityApi = {
  full: () => api<FullAuthorityView>('/api/authority/full'),
  enable: (hours: number, reason?: string) => api<FullAuthorityView>('/api/authority/full', { method: 'POST', body: { hours, reason } }),
  disable: () => api<FullAuthorityView>('/api/authority/full', { method: 'POST', body: { off: true } }),
  bold: () => api<{ on: boolean }>('/api/authority/bold'),
  setBold: (on: boolean) => api<{ on: boolean }>('/api/authority/bold', { method: 'POST', body: { on } }),
}

export interface MaintenanceView {
  canConfirm?: boolean
  pending?: { id: string; taskId: string; runId: string; reason: string; expiresAt: number }[]
  ok: boolean; sessionId: string; available: boolean; reason: string; message: string
  defaultDurationMs: number; maxDurationMs: number; lease: any | null; engine: 'yuanshu'
}
export const MaintenanceApi = {
  status: (sessionId: string) => api<MaintenanceView>(`/api/maintenance/status?session=${encodeURIComponent(sessionId)}`),
  request: (body: { sessionId: string; taskId: string; runId: string; durationMs?: number }) => api<any>('/api/maintenance/requests', { method: 'POST', body, timeoutMs: 75000 }),
  revoke: (leaseId: string, sessionId: string) => api<any>(`/api/maintenance/leases/${encodeURIComponent(leaseId)}/revoke`, { method: 'POST', body: { sessionId } }),
}

// ── 系统面板：说明 / 检测更新 ──
export type ExternalAgentsStatus = {
  enabled: boolean; dailyCap: number; usedToday: number
  on?: Record<string, boolean>
  agents?: Record<string, { label: string; available: boolean; version: string; reason: string; install?: string }>
  codexProfile?: {
    provider: string; model: string; baseUrl?: string; ready: boolean; reason?: string
  } | null
  qwenProfile?: {
    provider: string; model: string; baseUrl?: string; ready: boolean; reason?: string
  } | null
}

export const SystemApi = {
  info: () => api<any>('/api/system/info'),
  checkUpdate: () => api<any>('/api/system/check-update'),
  doctor: () => api<{ checkedAt: string; summary: { ok: number; warn: number; fail: number }; items: { key: string; label: string; status: 'ok' | 'warn' | 'fail'; detail: string }[] }>('/api/system/doctor'),
  addons: () => api<{ addons: { id: string; label: string; size: string; use: string; installed: boolean }[]; jobs: Record<string, { state: 'running' | 'done' | 'error'; log: string[]; error: string }> }>('/api/system/addons'),
  installAddon: (id: string) => api<{ id: string; state: string }>(`/api/system/addons/${encodeURIComponent(id)}/install`, { method: 'POST', body: {} }),
  applyUpdate: (body?: { engine?: boolean; expectedSha?: string }) => api<any>('/api/update/apply', { method: 'POST', body: body || {}, timeoutMs: 1200000 }),
  rollbackUpdate: () => api<{ ok?: true; message?: string; error?: string; restartScheduled?: boolean; version?: string }>('/api/update/rollback', { method: 'POST', body: {}, timeoutMs: 1200000 }),
  token: () => api<{ token: string; tokenFile: string }>('/api/system/token'),
  // 2026-11-19：外部智能体（Claude Code / Codex）开关
  externalAgents: () => api<ExternalAgentsStatus>('/api/system/external-agents'),
  saveExternalAgents: (body: { enabled?: boolean; dailyCap?: number; agents?: Record<string, boolean>; codexProfile?: { provider: string; model: string; baseUrl?: string } | null; qwenProfile?: { provider: string; model: string; baseUrl?: string } | null }) => api<ExternalAgentsStatus>('/api/system/external-agents', { method: 'POST', body }),
  // 首启向导：status 免鉴权、只回布尔值；soul/done 需要登录且仅在新装 pending 期间有效
  setupStatus: async (): Promise<{ needsSetup: boolean }> => {
    // 5 秒超时：远程地址不通时别卡在「检查中」，按非新装处理 → 走登录页
    const ctrl = new AbortController(); const tmo = setTimeout(() => ctrl.abort(), 5000)
    try { const r = await fetch(apiUrl('/api/setup/status'), { signal: ctrl.signal }); return r.ok ? await r.json() : { needsSetup: false } }
    catch { return { needsSetup: false } }
    finally { clearTimeout(tmo) }
  },
  // 新装且本机直连时领取令牌（Tauri 桌面端打开不带 ?t=），其余情况返回空串 → 走登录页
  setupClaim: async (): Promise<string> => {
    try {
      const r = await fetch(apiUrl('/api/setup/claim'), { method: 'POST' })
      if (!r.ok) return ''
      const d = await r.json()
      return typeof d?.token === 'string' ? d.token : ''
    } catch { return '' }
  },
  setupSoul: (body: { name?: string; called?: string }) => api<{ ok: boolean; unchanged: boolean; name?: string; called?: string }>('/api/setup/soul', { method: 'POST', body }),
  setupDone: () => api<{ ok: boolean }>('/api/setup/done', { method: 'POST', body: {} }),
  persona: () => api<{ definition: { name: string; age: number; gender: string; kind: string; called: string }; source: string }>('/api/persona'),
  // 2026-10-25：人格段解析元数据（与提示词同源）。
  // 只给每段的 id/名称/字数，正文走 personaPart() 按需取。
  // 注：这里曾经还有「语气档」的读写（会话级/工作区级）——已拆掉，理由见
  // engine/persona-resolve.mjs 头注释：语气该由灵魂主导，不该是往提示词里塞一句话。
  personaResolution: () => api<{
    resolution: PersonaResolution | null
    expressionPresets?: { id: string; label: string }[]
    maxExpressionChars?: number
  }>('/api/persona'),
  // 2026-10-25：表达微调（只改表达方式，不改身份；服务端会拒掉改名/换人格这类内容）
  setPersonaExpression: (style: string | null) => api<{ ok: boolean; error?: string; resolution: PersonaResolution }>(
    '/api/persona/expression', { method: 'POST', body: { style } },
  ),
  setPersonaSessionExpression: (sessionId: string, style: string | null) => api<{ ok: boolean; error?: string; resolution: PersonaResolution }>(
    '/api/persona/expression/session', { method: 'POST', body: { sessionId, style } },
  ),
  expressionHistory: (limit = 10) => api<{ items: { id: string; at: number; key: string; action: string; from: any; to: any }[] }>(
    `/api/persona/expression/history?limit=${limit}`,
  ),
  rollbackExpression: (body: { id?: string; key?: string }) => api<{ ok: boolean; error?: string; resolution: PersonaResolution }>(
    '/api/persona/expression/rollback', { method: 'POST', body },
  ),
  personaPart: (id: string) => api<{ id: string; label: string; chars: number; text: string }>(
    `/api/persona/part?id=${encodeURIComponent(id)}`,
  ),
  // 2026-10-26：反馈收件箱（自动上报也在这里，做成可看的卡片）
  proactiveList: () => api<{ ok: boolean; watches: { id: string; title: string; keywords: string[]; status: string; createdAt: number }[]; loops: { key: string; kind: string; title: string; status: string; attempts: number; lastActionAt: number; lastAction: string }[]; actions: { at: number; action: string; title: string }[] }>('/api/proactive'),
  proactiveWatch: (title: string) => api<{ ok: boolean; error?: string }>('/api/proactive/watch', { method: 'POST', body: JSON.stringify({ title }) }),
  proactiveStop: (id: string) => api<{ ok: boolean }>('/api/proactive/stop', { method: 'POST', body: JSON.stringify({ id }) }),
  wikiList: () => api<{ ok: boolean; items: { name: string; bytes: number; updatedAt: number }[]; index: string }>('/api/wiki'),
  wikiPage: (topic: string) => api<{ ok: boolean; content?: string; error?: string }>(`/api/wiki/${encodeURIComponent(topic)}`),
  wikiRebuild: () => api<{ ok: boolean; written: string[]; kept: string[]; topics: number }>('/api/wiki/rebuild', { method: 'POST' }),
  feedback: () => api<{ items: { id: string; at: number; title: string; detail?: string; status: string; kind?: string; signature?: string; env?: unknown }[] }>('/api/feedback'),
  feedbackSummary: () => api<{ groups: { signature: string; kind: string; count: number; lastAt: number; status: string; title: string }[] }>('/api/feedback/summary'),
  // 2026-10-26：自动研判——能不能对上号、为什么对不上、一段可复制的回信
  feedbackTriage: () => api<{
    items: { id: string; status: string; matchable: boolean; kind: string; reasons: string[]; reply: string; triage: string }[]
    summary: { matchable: number; unmatched: number; total: number }
  }>('/api/feedback/triage'),
  feedbackReply: (id: string, body: { kind: 'triage' | 'resolved'; text?: string; change?: string; verify?: string; version?: string }) =>
    api<{ ok?: boolean; reply?: { id: string; at: number; kind: string; text: string; relayed: boolean }; relay?: { ok: boolean; error?: string } }>(
      `/api/feedback/${encodeURIComponent(id)}/reply`, { method: 'POST', body },
    ),
  feedbackMark: (id: string, status: 'open' | 'done' | 'wontfix', proof?: {change:string; verify?:string}) =>
    api<{ ok?: boolean }>(`/api/feedback/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, ...proof } }),
  // 2026-10-25：今日建议（自己找活）
  ideas: () => api<{ generatedAt: number; items: { id: string; text: string; reason: string; score: number; kind: string }[] }>('/api/ideas'),
  acceptIdea: (id: string) => api<{ ok: boolean; error?: string; steps?: string[] }>('/api/ideas/accept', { method: 'POST', body: { id } }),
  dismissIdea: (id: string) => api<{ ok: boolean }>('/api/ideas/dismiss', { method: 'POST', body: { id } }),
  ideaGoals: () => api<{ items: { id: string; text: string; steps: { id: number; text: string; done: boolean }[] }[] }>('/api/ideas/goals'),
  completeIdeaStep: (goalId: string, stepId: number) => api<{ ok: boolean; left?: number; error?: string }>(
    '/api/ideas/goals/step', { method: 'POST', body: { goalId, stepId } },
  ),
  changeToken: (token: string) => api<{ ok: boolean }>('/api/system/token', { method: 'POST', body: { token } }),
  saveNetwork: (body: { domains: { domain: string; desc: string }[] }) =>
    api<{ ok: boolean; domains: { domain: string; desc: string }[] }>('/api/system/network', { method: 'POST', body }),
}

// ── 引擎面板（旧版引入：组件实现 / 插件注册表 / 动态注册 / /api/engine/chat）──
// 2026-11-19：技能 / 工具热度（能力页按热度分组；钉住 / 收起 / 整体开关）
export type HeatTier = 'hot' | 'warm' | 'cold' | 'idle'
export interface HeatItem { kind: 'tool' | 'skill'; name: string; score: number; tier: HeatTier; count30: number; trend: number[]; count: number; fail: number; avgMs: number | null; lastAt: string | null; pinned: boolean; hidden: boolean }
export interface HeatSnapshot { enabled: boolean; hotToolCap: number; backfilledAt: string | null; items: HeatItem[] }
export const HeatApi = {
  get: () => api<HeatSnapshot>('/api/usage-heat'),
  set: (body: { kind?: 'tool' | 'skill'; name?: string; action?: 'pin' | 'hide' | 'reset'; enabled?: boolean }) => api<HeatSnapshot>('/api/usage-heat', { method: 'POST', body }),
}
export const EngineApi = {
  status: () => api<any>('/api/engine/status'),
  tools: () => api<{ tools: { name: string; description: string; group?: 'builtin' | 'mcp' | 'toolpack'; folded?: boolean }[]; count: number; dsh: boolean; skill: boolean }>('/api/engine/tools'),
  pair: () => api<{ primary: string; secondary: string; catalog: { id: string; label: string; canLead: boolean; desc: string; intro?: string; can?: string[]; cannot?: string[] }[]; lead: string; deferred: string | null; eval?: { passed: number; total: number; score: number; byTag?: Record<string, { passed: number; total: number }> } }>('/api/engine/pair'),
  savePair: (body: { primary?: string; secondary?: string; swap?: boolean }) =>
    api<{ primary: string; secondary: string; lead: string; deferred: string | null; error?: string }>('/api/engine/pair', { method: 'POST', body }),
  registerPlugin: (def: any) => api<any>('/api/engine/plugins/register', { method: 'POST', body: def }),
  unregisterPlugin: (id: string) => api<any>('/api/engine/plugins/unregister', { method: 'POST', body: { id } }),
}

export type RunPhase = 'queued' | 'thinking' | 'executing' | 'remembering' | 'delivering' | 'stopping' | 'completed' | 'failed' | 'stopped' | 'interrupted' | 'unknown'
export interface RunSummary {
  deliveries?: GeneralTeamDelivery[]
  deliveriesUnavailable?: boolean
  backgroundRecovery?: { enabled: boolean; used: number; maxResumes: number; deadlineAt: string; state: string; reason: string | null } | null
  explanation?: WorkExplanationData
  id: string; sessionId: string; status: string; phase: RunPhase; messagePreview: string; toolCount: number; memoryCount: number; memoryPreview: string | null; error: string | null; resumeAvailable?: boolean; durationMs?: number | null; failureCategory?: string | null
}
export interface RunOverview { active: RunSummary[]; recent: RunSummary[]; health: { status: 'idle' | 'busy' | 'degraded'; activeCount: number; failedCount: number } }
export interface GeneralTeamDelivery {
  deliveryId: string; draft: string; target: string; evidencePath: string; proposalId?: string; artifactDigest: string
  scope: 'text_pipeline_only'; decision: string; acceptance: { status: string; checkedAt?: string }
}
export const RunApi = {
  overview: (sessionId?: string) => api<RunOverview>(`/api/run/overview${sessionId ? `?session=${encodeURIComponent(sessionId)}` : ''}`),
  get: (id: string) => api<RunSummary & { lastSeq: number }>(`/api/runs/${encodeURIComponent(id)}`),
  resume: (id: string) => api<RunSummary & { lastSeq: number }>(`/api/runs/${encodeURIComponent(id)}/resume`, { method: 'POST' }),
}

// ── 用量统计（按 provider/模型聚合）──
export interface ProviderStat { provider: string; input: number; output: number; cacheRead?: number; cost: number; messages: number }
export const StatsApi = {
  providers: () => api<{ providers: ProviderStat[] }>('/api/stats/providers'),
  global: () => api<any>('/api/stats/global'),
  // 工作台 7 天用量分桶（09-03）
  daily: () => api<{ days: { day: string; label: string; input: number; output: number; cost: number; messages: number; sessions: number }[] }>('/api/stats/daily'),
}

// 工作台：subagent 异步运行（best-effort 扫描，无落盘时返回空）
export interface SubagentRun { id: string; agent: string; state: string; task: string; startedAt?: string | null; updatedAt?: string | null }

// ── 改动与验收工作台：只读 Git 快照 ──
export interface GitReviewFile {
  path: string
  status: 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked'
  code: string
  additions: number | null
  deletions: number | null
}
export interface GitReview {
  isRepo: boolean
  error?: string
  branch: string | null
  /** Git root used by the review workbench (the application repository, not the content workspace). */
  root?: string
  files: GitReviewFile[]
  filesTotal?: number
  filesTruncated?: boolean
  diff: string
  diffTruncated: boolean
  verification: { state: 'unknown' | 'running' | 'passed' | 'failed' | 'stale'; recordedAt?: string; checks: { name?: string; state?: string; durationMs?: number }[] }
}
export const GitReviewApi = {
  review: () => api<GitReview>('/api/git/review'),
}

export interface AIBodyModule {
  label: string; path: string; available: boolean
  /** 土壤五项才有：内部 key 与真实读数（服务端已算出，台前此前只用了 available） */
  key?: string
  status?: 'observed' | 'not_observed' | 'unavailable' | string
  statusLabel?: string
  summary?: string
  details?: Record<string, unknown> | null
}
export interface AIBodyLayer { id: 'host' | 'organism' | 'expression' | string; label: string; summary: string; modules: AIBodyModule[] }
export interface AIBodyTheory { id: string; label: string; detail: string; evidence: string[] }
export interface AIBodyOverview {
  updatedAt?: string; observedAt?: string; principle: string; theory: AIBodyTheory[]; layers: AIBodyLayer[]
  observationContext?: { sessionId?: string; runId?: string; scope: string }
  companionship?: { continuity: string; memory: string; boundary: string }
  evolution?: { mode: string; status?: string; humanApproval: boolean | null; rollback: boolean | null; scope: string[]; protected: string[] }
}
// 天团运行态（2026-09-19）：工作台「天团」视图读这个（只读，来自 工程/多AI角色扮演系统/team-run.json）
export type TeamLaunch = { id?: string; status: string; task?: string; at?: string; endedAt?: string; note?: string; runId?: string; sessionId?: string }
export type TeamAcceptance = { status: string; proposalId?: string; checkedAt?: string }
export const TeamRunApi = {
  start: (body: { task: string; sessionId: string; clientRequestId: string; workflow?: 'team-general' | 'team-video' }) => api<{ runId: string; sessionId: string; status: string }>('/api/team/run', { method: 'POST', body }),
  stop: (id: string) => api<{ ok: boolean }>('/api/team/stop', { method: 'POST', body: JSON.stringify({ id }) }),
  resume: (id: string) => api<{ ok: boolean }>('/api/team/resume', { method: 'POST', body: JSON.stringify({ id }) }),
  get: () => api<{ ok: boolean; run: Record<string, unknown> | null; snapshotKind?: 'current' | 'history' | 'none'; hint?: string; launch?: TeamLaunch | null; acceptance?: TeamAcceptance | null }>('/api/team/run'),
}

export const AIBodyApi = {
  overview: () => api<AIBodyOverview>('/api/aibody'),
}

export interface SubagentHistoryRun {
  id: string
  runId: string
  source: 'mission' | 'async' | string
  missionId?: string
  agent: string
  state: string
  status: string
  task: string
  startedAt?: string | null
  updatedAt?: string | null
  completedAt?: string | null
  durationMs?: number | null
  model?: string
  toolCount?: number
  eventCount?: number
  error?: string
  acceptanceStatus?: string
  reviewFindings?: string[]
  residualRisks?: string[]
}
export interface SubagentMission {
  id: string
  title: string
  objective?: string
  status: string
  createdAt?: string | null
  updatedAt?: string | null
  cwd?: string
  summary?: string
  acceptanceStatus?: string
  runs: SubagentHistoryRun[]
  artifacts: { kind: string; name: string; path: string; description?: string }[]
}
export interface SubagentHistory {
  updatedAt?: string
  counts: { missions: number; runs: number; failed: number }
  missions: SubagentMission[]
  runs: SubagentHistoryRun[]
}
export const SubagentApi = {
  runs: () => api<{ runs: SubagentRun[] }>('/api/subagent/runs'),
  history: () => api<SubagentHistory>('/api/subagent/history'),
}

// ── 定时任务（时间引擎）──
export interface TimeTaskRun {
  queueId: string; startedAt: string; durationMs: number; status: string; result: string
  runId?: string
  trigger?: 'manual' | 'schedule'
  delivery?: { status: 'sent' | 'failed' | 'paused' | 'in-app' | 'unconfirmed'; wechat?: string; pushplus?: string; eventId?: string | null }
}
export interface TimeTask { id: string; type: 'daily' | 'weekly' | 'once'; at: string; day?: number | null; date?: string | null; prompt: string; label: string; created: string; lastRun?: string | null; runs?: number; state?: string; running?: boolean; history?: TimeTaskRun[] }
export const TasksApi = {
  list: (filter?: { day?: string; q?: string }) => {
    const qs = new URLSearchParams(Object.entries(filter || {}).filter(([, v]) => v)).toString()
    return api<{ tasks: TimeTask[] }>(`/api/time/tasks${qs ? `?${qs}` : ''}`)
  },
  create: (body: { type: string; at: string; day?: number; date?: string; prompt: string; label?: string }) =>
    api<{ id?: string; error?: string }>('/api/time/tasks', { method: 'POST', body }),
  remove: (id: string) => api<{ removed: boolean }>(`/api/time/tasks?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  // 任务中心 v2：状态机 / 手动执行 / 运行历史
  setState: (id: string, action: 'pause' | 'resume' | 'archive') =>
    api<{ ok?: boolean; state?: string; error?: string }>('/api/time/tasks', { method: 'PATCH', body: { id, action } }),
  runNow: (id: string) => api<{ ok?: boolean; queueId?: string; error?: string }>('/api/time/tasks/run', { method: 'POST', body: { id } }),
  stopRun: (id: string) => api<{ stopped?: boolean; error?: string }>('/api/time/tasks/stop', { method: 'POST', body: { id } }),
  history: (id: string) => api<{ history: TimeTaskRun[] }>(`/api/time/tasks/history?id=${encodeURIComponent(id)}`),
}

// ── 工作空间 ──
export const WsApi = {
  tree: (p = '') => api<{ items: { name: string; type: string; path: string }[]; current: string }>(`/api/ws/tree?path=${encodeURIComponent(p)}`),
  read: (p: string) => api<{ content: string; name: string; path: string }>(`/api/ws/read?path=${encodeURIComponent(p)}`),
  write: (path: string, content: string) => api<{ ok: boolean }>('/api/ws/write', { method: 'POST', body: { path, content } }),
  search: (q: string) => api<{ results?: any[] }>(`/api/ws/search?q=${encodeURIComponent(q)}`),
  artifacts: () => api<{ artifacts: Artifact[] }>('/api/ws/artifacts'),
  deliveries: () => api<{ deliveries?: AssetDelivery[] }>('/api/ws/deliveries'),
  preview: (path: string) => api<{ kind: 'presentation'; name: string; slides: { index: number; title: string; lines: string[] }[]; note?: string }>('/api/ws/preview', { method: 'POST', body: { path }, timeoutMs: 30000 }),
  // 交付：把工作空间文件复制到 交付/ 目录（版本化）
  deliver: (sourcePath: string, name?: string) => api<{ ok: boolean; path: string; version: number }>('/api/ws/deliver', { method: 'POST', body: { sourcePath, name } }),
  rename: (oldPath: string, newName: string) => api<{ ok: boolean; path: string }>('/api/ws/rename', { method: 'POST', body: { oldPath, newName } }),
  delete: (path: string) => api<{ ok: boolean }>('/api/ws/delete', { method: 'POST', body: { path, confirmed: true } }),
  // 上传：base64 写入工作空间并推送到会话（sessionId 可空，但为空时服务端只能"猜"挂到哪个会话）
  upload: (name: string, data: string, sessionId?: string) => api<{ ok?: boolean; path?: string; sessionId?: string | null; attachedTo?: string | null; guessedSession?: boolean }>('/api/files/upload', { method: 'POST', body: { name, data, sessionId: sessionId || '' }, timeoutMs: 120000 }),
}

// ── 模型管理 ──
export interface MediaObservationSnapshot {
  scope: 'process'; startedAt: string; maxItems: number; retentionHours: number
  items: { id: number; at: string; kind: 'image' | 'video' | 'tts'; provider: string; model: string;
    phase: string; status: number | null; code: string; message: string }[]
}
export type ModelDefaults = {
  defaultModel: string
  fallbacks: string[]
  budget: { enabled: boolean; dailyTokens: number; downgrade: boolean; usedToday: number }
}

export const KeysApi = {
  manage: () => api<any>('/api/models/manage'),
  // 2026-11-19：模型中心「默认设置」
  defaults: () => api<ModelDefaults>('/api/models/defaults'),
  saveDefaults: (body: { defaultModel?: string; fallbacks?: string[]; dailyTokens?: number; downgrade?: boolean; budgetEnabled?: boolean }) => api<ModelDefaults>('/api/models/defaults', { method: 'POST', body }),
  mediaObservations: () => api<MediaObservationSnapshot>('/api/models/media-observations'),
  presets: () => api<any>('/api/keys/presets'),
  status: () => api<any>('/api/keys/status'),
  apply: (body: any) => api<any>('/api/keys/apply', { method: 'POST', body }),
  add: (body: any) => api<any>('/api/models/add', { method: 'POST', body }),
  discover: (body: any) => api<any>('/api/models/discover', { method: 'POST', body }),
  verify: (body: { provider: string; modelId: string }) => api<import('./types').Model['verification']>('/api/models/verify', { method: 'POST', body }),
  catalog: (body: { provider: string }) => api<{ ok: boolean; provider: string; models: { id: string; name: string }[]; configured: string[]; modelCount: number; truncated?: number }>('/api/models/catalog', { method: 'POST', body }),
  select: (body: { provider: string; modelIds: string[] }) => api<{ ok: boolean; saved?: boolean; provider: string; modelCount: number; models: string[]; warning?: string }>('/api/models/select', { method: 'POST', body }),
  remove: (provider: string) => api<any>('/api/models/remove', { method: 'POST', body: { provider } }),
  switchModel: (body: any) => api<any>('/api/model', { method: 'POST', body }),
}

// ── 手机扫码登录（2026-10-22）──
export type PairDevice = { id: string; name: string; createdAt: string; lastSeenAt?: string | null; ua?: string }
export const PairApi = {
  create: () => api<{ code: string; url: string; expiresAt: number; ttlMs: number }>('/api/pair/create', { method: 'POST', body: {} }),
  status: (code: string) => api<{ status: 'pending' | 'claimed' | 'approved' | 'expired'; deviceName?: string; expiresAt?: number }>(`/api/pair/status?code=${encodeURIComponent(code)}`),
  approve: (code: string) => api<{ ok: boolean; deviceId?: string; deviceName?: string; token?: string; reason?: string }>('/api/pair/approve', { method: 'POST', body: { code } }),
  devices: () => api<{ items: PairDevice[] }>('/api/pair/devices'),
  revoke: (id: string) => api<{ ok: boolean }>('/api/pair/revoke', { method: 'POST', body: { id } }),
}

// ── 守护形态（2026-10-22）：Windows 服务优先，计划任务回退 ──
export type WatchdogStatus = {
  mode: 'service' | 'task' | 'none'
  name?: string
  installed?: boolean
  state: string
  pid?: string
}
export const ServiceApi = {
  status: () => api<WatchdogStatus>('/api/service/status'),
  control: (action: 'start' | 'stop' | 'restart') => api<{ ok: boolean; mode?: string; action?: string; error?: string; message?: string }>('/api/service/control', { method: 'POST', body: { action } }),
}

// ── 今日晨报（2026-10-22）：服务端由已落盘事实拼出，不调模型 ──
export type MorningBrief = {
  date: string
  generatedAt: string
  headline: string
  lines: string[]
  night: { runs: number; failed: number; items: { label: string; at: string; status: string; durationMs: number; snippet: string }[] }
  promises: { pending: number; overdue: string[]; recent: string[] }
  slow: { count: number; top: { key: string; durationMs: number }[] }
  probe: string
}
export const BriefApi = {
  today: (refresh = false) => api<MorningBrief>(`/api/brief/today${refresh ? '?refresh=1' : ''}`),
}

// ── 长期目标（2026-11-23）：小语每天围绕目标跑一轮，出洞察卡 + 可选方案 ──
export type GoalInsight = {
  id: string
  at: string
  problem: string
  evidence: string
  confidence: 'high' | 'medium' | 'low'
  options: { id: string; label: string; detail: string }[]
}
export type LoopGoal = {
  id: string
  title: string
  detail: string
  status: 'active' | 'paused' | 'done'
  createdAt: string
  lastRunAt: string
  pending: GoalInsight[]
  log: { at: string; text: string }[]
}
// 目标页：全部洞察（含已选、已跳过、已过期）和全部进展，新的在前
export type GoalInsightFull = GoalInsight & { status: 'pending' | 'chosen' | 'skipped' | 'expired'; choice: string }
export type LoopGoalDetail = Omit<LoopGoal, 'pending'> & { pending: GoalInsight[]; insights: GoalInsightFull[] }
const goalPath = (id: string) => `/api/goal-loop/${encodeURIComponent(id)}`
export const GoalLoopApi = {
  list: () => api<{ goals: LoopGoal[]; maxActive: number }>('/api/goal-loop'),
  create: (title: string, detail = '') => api<{ ok: boolean; goal: LoopGoal }>('/api/goal-loop', { method: 'POST', body: { title, detail } }),
  update: (id: string, patch: Partial<Pick<LoopGoal, 'title' | 'detail' | 'status'>>) => api<{ ok: boolean; goal: LoopGoal }>(goalPath(id), { method: 'PATCH', body: patch }),
  remove: (id: string) => api<{ ok: boolean }>(goalPath(id), { method: 'DELETE' }),
  run: (id: string) => api<{ ok: boolean; goal: LoopGoal; added: number }>(`${goalPath(id)}/run`, { method: 'POST', timeoutMs: 180_000 }),
  history: async () => {
    const scope = presenceScope(), observedAt = Date.now()
    const result = await api<{ goals: LoopGoalDetail[]; maxActive: number }>('/api/goal-loop/history')
    return { ...result, scope, observedAt }
  },
  resolve: (id: string, insightId: string, action: 'choose' | 'skip', optionId?: string) =>
    api<{ ok: boolean; goal: LoopGoal; prompt: string }>(`${goalPath(id)}/insights/${encodeURIComponent(insightId)}`, { method: 'POST', body: { action, optionId } }),
}

// ── 项目工作空间：项目 ID 关联会话/目标/资产/版本/决定/下一步/反馈 ──
export type ProjectFeedback = { id: string; at: string; text: string; versionId?: string; versionLabel?: string; versionExists?: boolean | null; timepoint?: string; author?: string }
export type ProjectVersion = { id: string; label: string; at: string; assetPath?: string; note?: string; exists?: boolean; missing?: boolean; url?: string; isCurrent?: boolean; feedback?: ProjectFeedback[] }
export type ProjectMissingAsset = { kind: 'version' | 'asset'; id: string; label: string; path: string }
export type ProjectBrief = {
  generatedAt?: string; daysSinceUpdate?: number; resumePrompt: string
  currentVersion?: { id: string; label: string; assetPath: string; exists: boolean } | null
  latestSession?: { id: string; name: string; updatedAt: string; preview: string } | null
  latestFeedback?: ProjectFeedback | null
  missingAssets: ProjectMissingAsset[]
  missingRefs: { sessions: string[]; goals: string[] }
  pendingDecisions: { id: string; text: string }[]
  pendingGoalInsights: { goalId: string; goalTitle: string; insight: { id: string; at: string; problem: string } }[]
  openNextSteps: { id: string; text: string }[]
}
export type ProjectDetail = {
  id: string; name: string; description: string; status: 'active' | 'paused' | 'done'
  createdAt: string; updatedAt: string; rev: number; currentVersionId: string
  sessions: { id: string; addedAt?: string; exists: boolean; missing?: boolean; name?: string; updatedAt?: string; createdAt?: string; preview?: string }[]
  goals: { id: string; addedAt?: string; exists: boolean; missing?: boolean; title?: string; status?: string; pendingInsights?: { id: string; at: string; problem: string }[]; pendingCount?: number }[]
  assets: { id: string; path: string; name?: string; kind?: string; addedAt?: string; exists?: boolean; missing?: boolean; url?: string }[]
  versions: ProjectVersion[]
  decisions: { id: string; at: string; text: string; status: 'pending' | 'chosen' | 'skipped'; sourceGoalId?: string; sourceInsightId?: string }[]
  nextSteps: { id: string; at: string; text: string; done: boolean; doneAt?: string }[]
  feedback: ProjectFeedback[]
  latestSession?: ProjectDetail['sessions'][number] | null
  currentVersion?: ProjectVersion | null
  latestFeedback?: ProjectFeedback | null
  missingAssets: ProjectMissingAsset[]
  missingRefs: { sessions: string[]; goals: string[] }
  brief: ProjectBrief
}
export type ProjectSummary = {
  id: string; name: string; description: string; status: 'active' | 'paused' | 'done'
  createdAt: string; updatedAt: string; rev: number
  currentVersion: { id: string; label: string; assetPath: string; exists?: boolean } | null
  counts: { sessions: number; goals: number; assets: number; versions: number; decisions: number; nextSteps: number; feedback: number; openNextSteps: number; pendingDecisions: number }
  latestFeedbackAt: string; latestFeedbackText: string
}
const projectPath = (id: string) => `/api/projects/${encodeURIComponent(id)}`
export const ProjectsApi = {
  list: () => api<{ projects: ProjectSummary[] }>('/api/projects'),
  create: (body: { name: string; description?: string }) => api<{ project: ProjectDetail }>('/api/projects', { method: 'POST', body }),
  get: (id: string) => api<{ project: ProjectDetail }>(projectPath(id)),
  update: (id: string, patch: { name?: string; description?: string; status?: string; currentVersionId?: string; rev?: number }) =>
    api<{ project: ProjectDetail }>(projectPath(id), { method: 'PATCH', body: patch }),
  addItem: (id: string, type: string, body: Record<string, unknown> = {}) =>
    api<{ project: ProjectDetail }>(`${projectPath(id)}/items`, { method: 'POST', body: { type, ...body } }),
  updateItem: (id: string, type: string, itemId: string, body: Record<string, unknown> = {}) =>
    api<{ project: ProjectDetail }>(`${projectPath(id)}/items/${encodeURIComponent(itemId)}`, { method: 'PATCH', body: { type, ...body } }),
  removeItem: (id: string, type: string, itemId: string) =>
    api<{ project: ProjectDetail }>(`${projectPath(id)}/items/${encodeURIComponent(itemId)}`, { method: 'DELETE', body: { type } }),
}

// ── 她眼中的你：长期偏好（查来源、纠正、停用、删除；删除后不再注入/不被旧摘要恢复） ──
export type HerViewSource = { type?: string; label?: string; quote?: string; sessionId?: string; sessionName?: string; file?: string; at?: string }
export type HerViewItem = {
  id: string; text: string; category: string; source: HerViewSource | null; enabled: boolean
  createdAt: string; updatedAt: string; correctedAt?: string
  corrections?: { at: string; from: string; to: string }[]
}
export const HerViewApi = {
  list: () => api<{ items: HerViewItem[]; enabledCount: number; disabledCount: number; deletedCount: number }>('/api/you-in-my-eyes'),
  add: (body: { text: string; category?: string; source?: string | Record<string, unknown> }) =>
    api<{ ok: boolean; item: HerViewItem }>('/api/you-in-my-eyes', { method: 'POST', body }),
  update: (id: string, patch: { text?: string; category?: string; enabled?: boolean }) =>
    api<{ ok: boolean; item: HerViewItem }>(`/api/you-in-my-eyes/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch }),
  remove: (id: string) => api<{ ok: boolean }>(`/api/you-in-my-eyes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  importLegacy: () => api<{ ok: boolean; added: number; skipped: { tombstoned: number; suppressed: number; duplicate: number; invalid: number } }>('/api/you-in-my-eyes/import-legacy', { method: 'POST' }),
}

// ── 创作质检：视频黑帧/重复/字幕/声音、演示稿溢出、图片、代码；缺陷可定位到时间点/页码/文件 ──
export type QualityIssue = {
  code: string; severity: 'error' | 'warn' | 'info'; message: string
  file?: string; page?: number; line?: number; title?: string; selector?: string; reason?: string
  timepoint?: string; timeStart?: number; timeEnd?: number; durationSec?: number
}
export type QualityReport = {
  id?: string; ok: boolean; status?: string; kind: 'video' | 'deck' | 'image' | 'code'; target: string
  at?: string; pages?: number; issues: QualityIssue[]; summary?: Record<string, any>
}
export type QualityFixRound = {
  round: number; at?: string; beforeIssues: number; afterIssues: number | null
  changed?: boolean | null; fixSummary?: string; error?: string; remainingMs?: number
}
export type QualityAutoFixReport = {
  id?: string; kind: string; target: string; ok: boolean; status?: string; stoppedReason?: string
  maxRounds: number; budgetMs: number; elapsedMs?: number; rounds: QualityFixRound[]
  originalPath?: string; finalPath?: string
  before?: { ok?: boolean; issues: QualityIssue[] }; after?: { ok?: boolean; issues: QualityIssue[] }
  comparison?: { original?: string; current?: string; beforeCount: number; afterCount: number; beforeIssues: QualityIssue[]; afterIssues: QualityIssue[]; rounds: QualityFixRound[] }
}
export const CreativeQualityApi = {
  check: (kind: string, target: string) =>
    api<{ report: QualityReport }>('/api/creative-quality/check', { method: 'POST', body: { kind, target }, timeoutMs: 240_000 }),
  reports: () => api<{ reports: QualityReport[] }>('/api/creative-quality/reports'),
  autofix: (kind: string, target: string, opts?: { maxRounds?: number; budgetMs?: number }) =>
    api<{ report: QualityAutoFixReport }>('/api/creative-quality/autofix', { method: 'POST', body: { kind, target, ...(opts || {}) }, timeoutMs: 300_000 }),
}

// ── 多端接力：授权设备能力清单 + 任务进度/暂停/停止/预览（停止需执行端回执）──
export type RelayCapability = 'view' | 'initiate' | 'receive' | 'control' | 'preview'
export type RelaySelf = { kind: 'host' | 'device'; id: string; name: string; capabilities: RelayCapability[] }
export type RelayDevice = { id: string; name: string; capabilities: RelayCapability[]; createdAt?: string; lastSeenAt?: string | null; ua?: string; online?: boolean }
export type RelayPendingControl = { action: 'pause' | 'resume' | 'stop'; requestedAt: string; requestedBy: { kind: 'host' | 'device'; id: string; name: string } }
export type RelayJob = {
  id: string; title: string; prompt: string
  initiator: { kind: 'host' | 'device'; id: string; name: string }
  executor: string; executorName: string
  status: 'queued' | 'running' | 'paused' | 'completed' | 'failed' | 'stopped' | 'cancelled'
  displayStatus: 'queued' | 'running' | 'paused' | 'completed' | 'failed' | 'stopped' | 'cancelled' | 'stopping' | 'pausing' | 'resuming'
  pendingControl: RelayPendingControl | null
  executorOnline: boolean
  progress: { percent: number; message: string; updatedAt?: string }
  preview?: { text?: string; url?: string; at?: string } | null
  sessionId: string; runId: string; runIds?: string[]
  createdAt: string; updatedAt: string; startedAt?: string; pausedAt?: string; resumedAt?: string; finishedAt?: string; stopAckAt?: string
  error: string; revokedReason?: string; clientRequestId?: string
  events?: { at: string; type: string; text: string }[]
}
const relayJobPath = (id: string) => `/api/relay/jobs/${encodeURIComponent(id)}`
export const RelayApi = {
  devices: () => api<{ self: RelaySelf; items: RelayDevice[]; capabilities: RelayCapability[] }>('/api/relay/devices'),
  setCapabilities: (id: string, capabilities: RelayCapability[]) =>
    api<{ ok: boolean; device: RelayDevice }>(`/api/relay/devices/${encodeURIComponent(id)}/capabilities`, { method: 'PATCH', body: { capabilities } }),
  revokeDevice: (id: string) => api<{ ok: boolean; id: string }>(`/api/relay/devices/${encodeURIComponent(id)}/revoke`, { method: 'POST' }),
  jobs: () => api<{ items: RelayJob[]; self: RelaySelf }>('/api/relay/jobs'),
  get: (id: string) => api<{ job: RelayJob }>(relayJobPath(id)),
  create: (body: { title: string; prompt: string; executor?: string; clientRequestId: string }) =>
    api<{ job: RelayJob }>('/api/relay/jobs', { method: 'POST', body }),
  control: (id: string, action: 'pause' | 'resume' | 'stop') =>
    api<{ job: RelayJob }>(`${relayJobPath(id)}/control`, { method: 'POST', body: { action } }),
}

// ── 数据保障：本地加密增量备份、可选网盘镜像、存储用量、迁移演练 ──
export type DataGuardCategoryUsage = { key: string; label: string; files: number; bytes: number }
export type DataGuardSnapshot = {
  complete?: boolean
  id: string; createdAt: string; label?: string; labelText?: string; fileCount: number; bytes: number
  newObjects?: number; reusedObjects?: number; bytesAdded?: number; categories?: Record<string, number>
}
export type DataGuardDrillChecks = {
  credentialsCopied?: boolean; deviceAuthorizationCopied?: boolean; fingerprintCopied?: boolean
  verifiedAbsent?: string[]; skippedForbidden?: number; zeroForbidden?: boolean
  noCredentialCopied?: boolean; noDeviceAuthCopied?: boolean; noFingerprintCopied?: boolean; note?: string
}
export type DataGuardDrill = {
  projectFiles?: { total: number; missing: number; invalidIndex: boolean }
  skippedLarge?: number
  id?: string; at?: string; ok: boolean; snapshotId?: string; label?: string; snapshotCreatedAt?: string
  expectedCategories?: string[]; missingCategories?: string[]; categories?: Record<string, number>; manifestCounts?: Record<string, number>
  restoredFiles?: number; restoredBytes?: number; verifiedHashes?: number
  countsMatch?: boolean; integrityOk?: boolean; tempCleaned?: boolean; checks?: DataGuardDrillChecks
}
export type DataGuardStatus = {
  at: string; paths: { workspace: string; sessions: string; agent: string; backupRoot: string; keyFile: string }
  repo: { exists: boolean; algorithm?: string; kdf?: string; kdfParams?: Record<string, number>; createdAt?: string }
  keyFile: { exists: boolean; path: string }
  settings: { mirrorDir: string }
  snapshots: DataGuardSnapshot[]
  usage: {
    at?: string; categories: DataGuardCategoryUsage[]; source: { files: number; bytes: number }
    backup: { files: number; bytes: number; snapshots: number }; excludedForbiddenSeen?: number
  }
  lastDrill?: DataGuardDrill | { id?: string; at?: string; snapshotId?: string; ok?: boolean; restoredFiles?: number; summary?: DataGuardDrill } | null
  categories: { key: string; label: string }[]
  excluded: string[]
  encryption: { algorithm: string; kdf: string; keyLocation: string }
}
export type DataGuardBackupResult = {
  ok: boolean
  backup: {
    id: string; createdAt: string; label: string; fileCount: number; totalBytes: number
    newObjects: number; reusedObjects: number; bytesAdded: number; skippedLarge?: number; forbiddenSkipped?: number
    categories: Record<string, { count: number; bytes: number }>; manifest?: string; backupRoot?: string
  }
  mirror?: { ok: boolean; dir?: string; copiedObjects?: number; copiedSnapshots?: number; error?: string } | null
  warnings?: string[]
}
export const DataGuardApi = {
  status: () => api<DataGuardStatus>('/api/data-guard/status', { timeoutMs: 180_000 }),
  backup: (body: { label?: string; passphrase?: string; categories?: string[] }) =>
    api<DataGuardBackupResult>('/api/data-guard/backup', { method: 'POST', body, timeoutMs: 600_000 }),
  drill: (body: { passphrase?: string; snapshotId?: string }) =>
    api<{ drill: DataGuardDrill }>('/api/data-guard/drill', { method: 'POST', body, timeoutMs: 600_000 }),
  settings: (mirrorDir: string) =>
    api<{ ok: boolean; settings: { mirrorDir: string } }>('/api/data-guard/settings', { method: 'POST', body: { mirrorDir } }),
}

// ── 有边界的自主工作：目标 + 有效授权一起立项；离线先拦住；预算/时限/数据范围/高风险动作停下等伙伴 ──
export type AutonomyStep = {
  id: string; index: number; title: string; instruction: string; action: string; highRisk: boolean
  dataScopes: string[]; estimateCostCents: number
  status: 'pending' | 'running' | 'done' | 'failed' | 'cancelled'; startedAt?: number; finishedAt?: number
  runId?: string; resultPreview?: string; error?: string; stopRequested?: boolean; reportedUsd?: number
}
export type AutonomyWaiting = {
  kind: 'offline' | 'budget' | 'time_limit' | 'deadline' | 'expired' | 'data_scope' | 'action_scope' | 'high_risk' | 'revoked' | 'auth_unavailable' | string
  message: string; stepId?: string; requestedAt?: number; action?: string; instruction?: string; title?: string
  requiredScopes?: string[]; requiredAction?: string; budget?: string; used?: number; limit?: number; needed?: number
}
export type AutonomyGrant = {
  version?: number; allowedActions: string[]; dataScopes: string[]; maxSteps: number; maxCostCents: number
  timeLimitMs: number; deadline: number; expiresAt: number; createdAt?: number; revokedAt?: number; closedAt?: number
  extendedCount?: number; note?: string
}
export type AutonomyRun = {
  id: string; title: string; objective: string
  status: 'queued' | 'running' | 'stopping' | 'waiting_partner' | 'blocked_offline' | 'completed' | 'failed' | 'cancelled'
  online: boolean; grant: AutonomyGrant; usage: { steps: number; costCents: number; startedAt: number }
  steps: AutonomyStep[]; waiting: AutonomyWaiting | null
  approvals: { stepId: string; action: string; at: number; by?: any; note?: string; usedAt?: number }[]
  extensions: { at: number; waitingKind: string; patch: Record<string, unknown>; by?: any; note?: string }[]
  sessionId: string; createdAt: number; updatedAt: number; finishedAt: number; error: string
  events?: { at: number; type: string; text: string }[]
  remaining?: { steps: number; costCents: number; timeMs: number; deadlineMs: number | null; expiresMs: number; nextStepCostCents: number }
}
export const AutonomyApi = {
  list: () => api<{ items: AutonomyRun[]; limits: { dataScopes: string[]; normalActions: string[]; highRiskActions: string[] } }>('/api/autonomy/runs', { timeoutMs: 60_000 }),
  create: (body: { title: string; objective: string; steps: (string | Record<string, unknown>)[]; grant: Record<string, unknown> }) =>
    api<{ run: AutonomyRun }>('/api/autonomy/runs', { method: 'POST', body, timeoutMs: 60_000 }),
  get: (id: string) => api<{ run: AutonomyRun }>(`/api/autonomy/runs/${encodeURIComponent(id)}`),
  control: (id: string, action: 'offline' | 'online' | 'stop') =>
    api<{ run: AutonomyRun }>(`/api/autonomy/runs/${encodeURIComponent(id)}/control`, { method: 'POST', body: { action } }),
  partner: (id: string, body: { decision: 'approve' | 'reject' | 'extend'; grantPatch?: Record<string, unknown>; note?: string }) =>
    api<{ run: AutonomyRun }>(`/api/autonomy/runs/${encodeURIComponent(id)}/partner`, { method: 'POST', body }),
}

// ── 帮你跟进（2026-11-29）：用户自己说过要办的事 + 快用完的东西 ──
export type FollowupItem = {
  id: string; kind: 'todo' | 'supply'; supply?: string; text: string; at: string; due: string
  status: 'pending' | 'done' | 'dropped' | 'quiet'; asks: number; lastAskAt: string; snoozeUntil: string
  askAt: string; overdue: boolean; source?: string; closedAt?: string
}
export type SupplyInfo = { name: string; unit: string; lastStart: string; starts: number; days: number | null; explicit: boolean }
export type MutedTopic = { key: string; text: string; at: string }
export const FollowupApi = {
  list: () => api<{ open: FollowupItem[]; closed: FollowupItem[]; supplies: SupplyInfo[]; muted: MutedTopic[] }>('/api/followups'),
  add: (text: string) => api<{ ok: boolean; item: FollowupItem }>('/api/followups', { method: 'POST', body: { text } }),
  supply: (name: string, days?: number) => api<{ ok: boolean; item: FollowupItem | null; estimate: number | null }>('/api/followups/supply', { method: 'POST', body: { name, days } }),
  resolve: (id: string, action: 'done' | 'drop' | 'mute' | 'snooze' | 'reopen', days?: number) =>
    api<{ ok: boolean; item: FollowupItem }>(`/api/followups/${encodeURIComponent(id)}`, { method: 'POST', body: { action, days } }),
  unmute: (key: string) => api<{ ok: boolean }>('/api/followups/unmute', { method: 'POST', body: { key } }),
}

// ── 关于你（2026-11-29）：关系记忆 / 纠正记忆 / 固定约定，按段看、改、删 ──
export type AboutBlock = { id: string; heading: string; level: number; body: string }
export type AboutSource = { key: 'relation' | 'correction' | 'fixed'; label: string; file: string; blocks: AboutBlock[] }
export const AboutMeApi = {
  get: () => api<{ sources: AboutSource[] }>('/api/about-me'),
  edit: (id: string, body: string, heading?: string) => api<{ ok: boolean; sources: AboutSource[] }>('/api/about-me/edit', { method: 'POST', body: { id, body, heading } }),
  remove: (id: string) => api<{ ok: boolean; sources: AboutSource[] }>('/api/about-me/edit', { method: 'POST', body: { id, delete: true } }),
  // 记忆库（sqlite）里的偏好 / 事实：沿用 /api/memory 的增删改
  facts: (type: 'preference' | 'fact') => api<{ total: number; items: { id: string; summary: string; memory_type: string; updated_at: number; importance_score: number }[] }>(`/api/memory?memory_type=${type}&limit=50&view=recent`),
  editFact: (id: string, summary: string) => api<any>(`/api/memory/${encodeURIComponent(id)}`, { method: 'PATCH', body: { summary } }),
  removeFact: (id: string) => api<any>(`/api/memory/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

// ── 后台作业池（2026-10-23）──
export type BackgroundJob = {
  id: string
  kind: string
  title: string
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled'
  startedAt: string | null
  finishedAt: string | null
  durationMs: number
  resultPreview: string
  error: string
}
export const JobsApi = {
  list: () => api<{ running: number; queued: number; concurrency: number; titles: string[]; jobs: BackgroundJob[] }>('/api/jobs'),
  cancel: (id: string) => api<{ ok: boolean }>('/api/jobs/cancel', { method: 'POST', body: JSON.stringify({ id }) }),
}

// ── 单会话用量（2026-10-24）──
export type SessionUsage = {
  turns: number
  measured: number
  messages: number
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  total: number
  cost: number
  cacheHitRate: number | null
  tps: number | null
  /** 最近一轮的真实速度（界面上优先显示它；tps 是全会话中位数，几乎不动） */
  lastTps?: number | null
  /** 'median' 多轮中位 / 'single' 只有一条可用样本（单轮也能给数，但不是稳定速度） */
  tpsKind?: 'median' | 'single' | null
  tpsSamples?: number
  /** 首个 token 的平均延迟（ms）：单轮或短窗口时比 tok/s 更能代表体验 */
  firstMs?: number | null
  contextTokens: number
  contextPct: number | null
  model: string
  contextWindow: number
}
/** 人格段解析结果元数据（与提示词注入同源；不含正文）。 */
export interface PersonaResolution {
  chars: number
  /** 'session' / 'workspace' / 'none'：只表示有没有表达微调，不代表换了人格 */
  expressionMode?: 'session' | 'workspace' | 'none'
  workspaceExpression?: { id: string; label: string; at: number } | null
  sessionExpression?: { id: string; label: string; at: number } | null
  parts: { id: string; label: string; chars: number }[]
}

export const UsageApi = {
  session: (sessionId: string) => api<SessionUsage>(`/api/usage/session?sessionId=${encodeURIComponent(sessionId)}`),
}

// ── 天气（2026-10-24）──
export type WeatherNow = {
  at?: string
  latitude?: number
  longitude?: number
  place: string
  temp: number
  feels: number
  text: string
  icon: 'sun' | 'sun-cloud' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'
  high: number | null
  low: number | null
  rain: number | null
  wind: number
  humidity: number
  sunrise?: string | null
  sunset?: string | null
  hint?: string
  error?: string
}
export type CityOption = {name:string; latitude:number; longitude:number; region:string}
export type WeatherPlace = Omit<CityOption, 'region'> & {source:'manual'|'chat'|'existing'}
export type CitySuggestion = {name:string; ts:number|null}
export const WeatherApi = {
  place: () => api<{place:WeatherPlace|null}>('/api/weather/place'),
  configured: () => api<WeatherNow>('/api/weather?configured=1'),
  suggestions: () => api<{cities:CitySuggestion[]}>('/api/weather/suggestions',{method:'POST',body:{}}),
  search: (name:string) => api<{cities:CityOption[]}>('/api/weather/search',{method:'POST',body:{name}}),
  save: (place:WeatherPlace|null) => api<{place:WeatherPlace|null}>('/api/weather/place',{method:'POST',body:{place}}),
  now: () => api<WeatherNow>('/api/weather'),
}
