import { useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowRight, ArrowUp, CalendarDays, ChevronDown, Feather, History, Image, Moon, Paperclip, Sun, Sunrise, Sunset, X } from 'lucide-react'
import { SessionsApi, WsApi } from '../api'
import { useApp } from '../store'
import { currentScene, saveScene, sceneArt } from '../theme/scene'
import { chooseResumeSession } from '../lib/board-home-state.mjs'
import type { Route } from '../hooks/useHashRoute'
import type { FileAttachment } from '../components/chat/SendBox'
import { toast } from '../components/shell/Toast'
import '../theme/landing.css'

export type Launch = { sessionId: string; text: string; files: FileAttachment[] }
export type Draft = { text: string; file?: File }
const date = new Intl.DateTimeFormat('zh-CN', { month:'long', day:'numeric', weekday:'long' })
const clock = new Intl.DateTimeFormat('zh-CN', { hour:'2-digit', minute:'2-digit', hour12:false })
const periods = [
  [Sunrise, '早上好', '今天，想从哪件事开始？'],
  [Sun, '下午好', '歇一会儿，聊聊吧。'],
  [Sunset, '傍晚好', '趁天还没黑，聊一会儿吧。'],
  [Moon, '晚上好', '今天过得怎么样？'],
] as const

async function attach(file: File, sessionId: string) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let bin = ''
  for (let i=0; i<bytes.length; i+=32768) bin += String.fromCharCode(...bytes.subarray(i, i+32768))
  const { path } = await WsApi.upload(file.name, btoa(bin), sessionId)
  if (!path) throw Error('附件上传失败')
  return { path, content: (await WsApi.read(path)).content || '' }
}

export default function Home({ draft, pending, nav, launchRef }: {
  draft: Draft; pending: number; nav: (page: Route) => void; launchRef: RefObject<Launch | null>
}) {
  const { currentSessionId, sessions, selectSession, refreshSessions, models, currentModel, setCurrentModel } = useApp()
  const [now, setNow] = useState(() => new Date())
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(draft.file)
  const alive = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const scene = currentScene()
  const coast = scene.scene === 'coast'
  const hour = now.getHours()
  const [Glyph, greeting, question] = periods[hour < 5 ? 3 : hour < 12 ? 0 : hour < 17 ? 1 : hour < 19 ? 2 : 3]
  const resize = () => {
    if (!field.current) return
    field.current.style.height = 'auto'
    field.current.style.height = field.current.scrollHeight + 'px'
  }
  useEffect(() => {
    alive.current = true
    resize()
    const timer = setInterval(() => setNow(new Date()), 15000)
    return () => { alive.current = false; clearInterval(timer) }
  }, [])
  const submit = async () => {
    if (busy || !draft.text.trim()) return field.current?.focus()
    setBusy(true)
    try {
      const { id } = await SessionsApi.create()
      if (!alive.current || !id) return
      const files = file ? [await attach(file,id)] : []
      if (!alive.current) return
      launchRef.current = { sessionId: id, text: draft.text.trim(), files }
      draft.text = ''
      draft.file = undefined
      selectSession(id)
      nav('chat')
      void refreshSessions()
    } catch {
      if (alive.current) toast(file ? '新建会话或上传附件失败，请重试' : '新建会话失败，请重试', 'error')
    } finally { if (alive.current) setBusy(false) }
  }
  const changeFile = (value?: File) => { draft.file = value; setFile(value) }
  return <main className="ys-landing">
    <div className="ys-cover">
    {scene.mode === 'scene' && <div className="ys-sky"><img src={sceneArt(scene)} alt="" fetchPriority="high" /></div>}
    <div className="ys-intro">
      <div className="ys-date"><Glyph size={18}/>{date.format(now)}<i/><time>{clock.format(now)}</time></div>
      <h1>{greeting}<span>。</span></h1>
      <p>{question}</p>
      <form onSubmit={e => { e.preventDefault(); void submit() }}>
        {file && <button className="ys-file" type="button" disabled={busy} onClick={() => changeFile()} aria-label="移除附件"><X size={15}/>{file.name}</button>}
        <textarea ref={field} rows={1} disabled={busy} defaultValue={draft.text} aria-label="输入消息" placeholder="想和我聊点什么？"
          onChange={e => { draft.text = e.target.value; resize() }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault(); void submit()
            }
          }}/>
        <div className="ys-tools">
          <input hidden type="file" ref={input} onChange={e=>{ if (e.target.files?.length) changeFile(e.target.files[0]); e.target.value='' }}/>
          <button type="button" aria-label="附加文件" disabled={busy} onClick={()=>input.current?.click()}><Paperclip size={19}/></button>
          <label><select aria-label="对话模型" disabled={busy} value={currentModel} onChange={e=>setCurrentModel(e.target.value)}>
            <option value="auto/auto">自动选择</option>
            {models.filter(m=>!m.mediaOnly && m.enabled !== false).map(m=>{
              const key=m.provider+'/'+m.id
              return <option value={key} key={key}>{m.name || m.id}</option>
            })}
          </select><ChevronDown size={14}/></label>
          <button className="ys-send" aria-label="发送到新对话" disabled={busy}>{busy?'…':<ArrowUp size={24}/>}</button>
        </div>
      </form>
      <div className="ys-quick">
        <button onClick={()=>{ if (!currentSessionId) selectSession(chooseResumeSession(sessions)?.id || null); nav('chat') }}><History/>继续对话</button>
        <button onClick={()=>nav('board')}><CalendarDays/>今日安排</button>
        <button onClick={()=>nav('workshop')}><Feather/>开始创作</button>
      </div>
    </div>
    <footer>
      {pending ? <button onClick={()=>nav('goals')}><i/>有 {pending} 件事等你确认 <ArrowRight/></button> : <span/>}
      {scene.mode === 'classic' ? <button onClick={()=>nav('themes')}><Image/>外观与主题</button> :
      <button onClick={()=>void saveScene({...scene,scene:coast?'reading':'coast'}).catch(()=>toast('场景已在本机切换，未同步到服务端','error'))} title="切换场景">
        <Image/>{coast?'星海相遇':'窗边晚读'}<span className="ys-dots"><i/><i/></span>
      </button>}
    </footer>
    </div>
  </main>
}
