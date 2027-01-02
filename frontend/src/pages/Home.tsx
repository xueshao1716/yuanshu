import { useEffect, useRef, useState, type RefObject } from 'react'
import { ArrowRight, ArrowUp, CalendarDays, ChevronDown, Feather, History, Image, Moon, Paperclip, Pause, Play, Sun, Sunrise, Sunset, X } from 'lucide-react'
import { SessionsApi, WsApi } from '../api'
import HomeArtwork from '../components/HomeArtwork'
import { useHomePresence } from '../hooks/useHomePresence'
import { homePeriod, type Decision } from '../lib/home-presence.mjs'
import { useApp } from '../store'
import { homeChatModel, isChatMenuModel } from '../../../shared/model-capabilities.mjs'
import { currentScene, saveScene, sceneArt } from '../theme/scene'
import { chooseResumeSession } from '../lib/board-home-state.mjs'
import type { Route } from '../hooks/useHashRoute'
import type { FileAttachment } from '../components/chat/SendBox'
import { toast } from '../components/shell/Toast'
import { useSalutation } from '../hooks/useSalutation'
import '../theme/landing.css'

export type Launch = { sessionId: string; text: string; files: FileAttachment[]; model: string }
export type Draft = { text: string; file?: File }
const date = new Intl.DateTimeFormat('zh-CN', { month:'long', day:'numeric', weekday:'long' })
const clock = new Intl.DateTimeFormat('zh-CN', { hour:'2-digit', minute:'2-digit', hour12:false })
const periods = {
  morning: [Sunrise, '今天，想从哪件事开始？'],
  day: [Sun, '歇一会儿，聊聊吧。'],
  dusk: [Sunset, '趁天还没黑，聊一会儿吧。'],
  night: [Moon, '今天过得怎么样？'],
} as const
const experienceKey = 'yuanshu-home-living'

async function attach(file: File, sessionId: string) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let bin = ''
  for (let i=0; i<bytes.length; i+=32768) bin += String.fromCharCode(...bytes.subarray(i, i+32768))
  const { path } = await WsApi.upload(file.name, btoa(bin), sessionId)
  if (!path) throw Error('附件上传失败')
  return { path, content: (await WsApi.read(path)).content || '' }
}

export default function Home({ draft, decision, nav, launchRef }: {
  draft: Draft; decision: Decision | null | undefined; nav: (page: Route) => void; launchRef: RefObject<Launch | null>
}) {
  const { currentSessionId, sessions, selectSession, refreshSessions, models, currentModel, setCurrentModel, modelStatus, refreshModels } = useApp()
  const choices = models.filter(isChatMenuModel)
  const homeModel = homeChatModel(choices, currentModel)
  const [now, setNow] = useState(() => new Date())
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(draft.file)
  useEffect(() => {
    const update = () => {
      if (field.current) { field.current.value = draft.text; resize(); field.current.focus() }
    }
    window.addEventListener('yuanshu-draft-changed', update)
    return () => window.removeEventListener('yuanshu-draft-changed', update)
  }, [draft])
  const alive = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const scene = currentScene()
  const coast = scene.scene === 'coast'
  const hour = now.getHours()
  const greeting = useSalutation(hour)
  const period = homePeriod(hour)
  const [Glyph, question] = periods[period]
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(experienceKey) !== 'off' } catch { return true }
  })
  const living = enabled && scene.mode === 'scene'
  const presence = useHomePresence(living, decision, sessions)
  const openPresence = () => {
    if (presence.kind === 'decision') {
      const { goal, insight } = presence
      location.hash = '#/goals?' + new URLSearchParams({ goal, insight })
    } else if (presence.kind === 'working') {
      selectSession(presence.session)
      nav('chat')
    }
  }
  const toggleExperience = () => {
    try { localStorage.setItem(experienceKey, enabled ? 'off' : 'on') } catch {}
    setEnabled(!enabled)
  }
  const motionLabel = scene.motion === 'off' ? '开启动效' : '暂停动效'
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
    if (busy || modelStatus !== 'ready' || !draft.text.trim()) return field.current?.focus()
    setBusy(true)
    try {
      const { id } = await SessionsApi.create()
      if (!alive.current || !id) return
      const files = file ? [await attach(file,id)] : []
      if (!alive.current) return
      launchRef.current = { sessionId: id, text: draft.text.trim(), files, model: homeModel }
      setCurrentModel(homeModel)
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
  return <main className="ys-landing" data-presence={living ? presence.kind : undefined} data-period={living ? period : undefined}>
    <div className="ys-cover">
    {scene.mode === 'scene' && <HomeArtwork key={sceneArt(scene)} scene={scene} living={living}/>}
    <div className="ys-intro">
      <div className="ys-date"><Glyph size={18}/>{date.format(now)}<i/><time>{clock.format(now)}</time></div>
      <h1 title={living ? greeting : undefined}>{greeting}</h1>
      {living ? <div className="ys-presence" aria-live="polite">
        {presence.kind !== 'idle' && <button type="button" onClick={openPresence}>
          <span aria-hidden="true"/>
          {presence.kind === 'decision' ? '有 ' + presence.count + ' 件事想和你商量' : '正在处理你的对话，查看进度'}
          <ArrowRight size={16} aria-hidden="true"/>
        </button>}
      </div> : <p>{question}</p>}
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
          {modelStatus === 'error' ? <button type="button" className="ys-retry-models" onClick={() => void refreshModels()}>重试加载模型</button> :
          <label><select aria-label="对话模型" disabled={busy || modelStatus !== 'ready'} value={homeModel} onChange={e=>setCurrentModel(e.target.value)}>
            <option value="auto/auto">{modelStatus === 'loading' ? '加载模型…' : '自动选择'}</option>
            {choices.map(m=>{
              const key=m.provider+'/'+m.id
              return <option value={key} key={key}>{m.name || m.id}</option>
            })}
          </select><ChevronDown size={14}/></label>}
          <button className="ys-send" aria-label="发送到新对话" disabled={busy || modelStatus !== 'ready'}>{busy?'…':<ArrowUp size={24}/>}</button>
        </div>
      </form>
      <div className="ys-quick">
        <button onClick={()=>{ if (!currentSessionId) selectSession(chooseResumeSession(sessions)?.id || null); nav('chat') }}><History/>继续对话</button>
        <button onClick={()=>nav('board')}><CalendarDays/>今日安排</button>
        <button onClick={()=>nav('workshop')}><Feather/>开始创作</button>
      </div>
    </div>
    <footer>
      {!living && decision ? <button onClick={()=>nav('goals')}><i/>有 {decision.count} 件事等你确认 <ArrowRight/></button> : <span/>}
      {scene.mode === 'scene' && <div className="ys-view">
        <button type="button" onClick={toggleExperience}>{living ? '切回 A 版' : '共生空间'}</button>
        {living && <button type="button" aria-label={motionLabel} title={motionLabel}
          onClick={()=>void saveScene({...scene, motion:scene.motion === 'off' ? 'system' : 'off'}).catch(()=>toast('动效仅在本机切换，未同步到服务端','error'))}>
          {scene.motion === 'off' ? <Play/> : <Pause/>}
        </button>}
      </div>}
      {scene.mode === 'classic' || scene.pack ? <button onClick={()=>nav('themes')}><Image/>{scene.pack?.name || '外观与主题'}</button> :
      <button onClick={()=>void saveScene({...scene,scene:coast?'reading':'coast'}).catch(()=>toast('场景已在本机切换，未同步到服务端','error'))} title="切换场景">
        <Image/>{coast?'星海相遇':'窗边晚读'}<span className="ys-dots"><i/><i/></span>
      </button>}
    </footer>
    </div>
  </main>
}
