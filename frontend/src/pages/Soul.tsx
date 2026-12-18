import ThemedSelect from '../components/ThemedSelect'
import { useEffect, useRef, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { useApp } from '../store'
import PersonaEditor from '../soul/PersonaEditor'
import Genes from '../soul/Genes'
import History from '../soul/History'
import VoiceAppearance from '../soul/VoiceAppearance'
import DesktopPet from '../soul/DesktopPet'
import Memory from '../soul/Memory'
import HerView from '../soul/HerView'
import Cultivation from '../soul/cultivation/Panel'
import Overview, { groupOf, groups, sections, type Section } from '../soul/Overview'
import Growth from '../soul/Growth'
import AutoPatchCard from '../soul/AutoPatchCard'
import { usePatches } from '../soul/usePatches'
import { Learning, Mother, Rhythm, Team } from '../soul/LiveSections'
import { Confirmations, SessionChoice } from '../soul/Confirmations'
import { errorText } from '../soul/shared'
import '../soul/soul.css'

const draftSections: Section[] = ['identity', 'genes', 'history']

// 深链：#/soul?s=growth 直接落到「成长与自省」。
// 对话页那条状态带上的"信任 / 换代提案待批"就往这里跳——不然点了只能落到总览再自己找。
function initialSection(): Section {
  try {
    const raw = new URLSearchParams(location.hash.split('?')[1] || '').get('s')
    if (raw && sections.some(([id]) => id === raw)) return raw as Section
    if (/^#\/?autopatch(?:\?|$)/.test(location.hash)) return 'autopatch'
  } catch {}
  return 'overview'
}

export default function Soul() {
  const { currentSessionId } = useApp()
  const patches = usePatches()
  const { pending } = patches
  const [section,setSection] = useState<Section>(initialSection), [visited,setVisited] = useState<Section[]>([section])
  const [sessionId,setSessionId] = useState(currentSessionId || '')
  // 会话列表异步加载：进页面时当前会话可能还没就绪，就绪后自动补上，不让人从几百个会话里挑。
  useEffect(()=>{if(!sessionId&&currentSessionId)setSessionId(currentSessionId)},[currentSessionId,sessionId])
  const [busy,setBusy] = useState(false), [message,setMessage] = useState(''), [failed,setFailed] = useState(false), [dirty,setDirty] = useState(false)
  const running = useRef(false), heading = useRef<HTMLHeadingElement>(null)
  const select = (id: Section) => {
    setSection(id)
    setVisited(prev => [...prev.filter(v => v !== id), id])
    requestAnimationFrame(() => heading.current?.focus())
  }
  const open = (id: Section) => {
    const [path, query] = location.hash.split('?')
    const params = new URLSearchParams(query)
    params.set('s', id)
    history.replaceState(history.state, '', path + '?' + params)
    select(id)
  }
  useEffect(() => {
    const onHash = () => {
      if (/^#\/?(?:soul|autopatch)(?:\?|$)/.test(location.hash)) select(initialSection())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const run = async (work:()=>Promise<unknown>) => {
    if(running.current) return false
    running.current=true; setBusy(true); setFailed(false); setMessage('正在处理；若需要批准，请核对下方确认卡。')
    try {await work(); setMessage('操作已完成。'); return true}
    catch(e) {setFailed(true); setMessage(errorText(e)); return false}
    finally {running.current=false; setBusy(false)}
  }
  useEffect(() => {
    if(!dirty && !busy) return
    const unload = (e:BeforeUnloadEvent) => {e.preventDefault(); e.returnValue=''}
    const leave = (e:Event) => {
      if (busy) {e.preventDefault(); setFailed(false); setMessage('当前操作尚未结束，请先确认或拒绝，或等待请求结束。'); return}
      if (!window.confirm('人格草稿尚未保存。离开会丢弃草稿，确定离开吗？')) e.preventDefault()
    }
    window.addEventListener('beforeunload',unload)
    window.addEventListener('yuanshu:before-route',leave)
    return ()=>{window.removeEventListener('beforeunload',unload); window.removeEventListener('yuanshu:before-route',leave)}
  },[dirty,busy])
  const title = sections.find(([id])=>id===section)!
  const group = groupOf(section)
  // 回到某组时停在上次看的子标签，而不是每次都跳回第一个。
  const lastIn = (ids: readonly Section[]) => [...visited].reverse().find(v => ids.includes(v)) || ids[0]
  const props = {sessionId,busy,run}
  return <div className="soul-page">
    <div className="soul-shell">
      <PageHeader title="灵魂培养中心"
        actions={pending > 0 && section !== 'autopatch' && <button className="soul-patch-alert" onClick={() => open('autopatch')}>{pending} 个补丁待审</button>}
        meta={dirty && <span role="status" className="text-pi-warning">人格草稿未保存 · 分区切换会保留，离开页面前请处理</span>} />
      <div className="soul-layout">
        <nav className="soul-nav" aria-label="培养分区">{groups.map(([gid,label,ids])=><button key={gid} aria-current={group[0]===gid?'page':undefined} onClick={()=>open(lastIn(ids))}><span>{label}</span></button>)}</nav>
        <label className="soul-mobile-nav">培养分区<ThemedSelect value={group[0]} onChange={e=>open(lastIn(groups.find(g=>g[0]===e.target.value)![2]))}>{groups.map(([gid,label])=><option key={gid} value={gid}>{label}</option>)}</ThemedSelect></label>
        <main className="soul-workarea">
          <header className="soul-section-heading"><h2 ref={heading} tabIndex={-1}>{group[1]}</h2>
            {group[2].length>1&&<div className="soul-subtabs" role="group" aria-label={`${group[1]}子分区`}>{group[2].map(id=><button key={id} aria-pressed={section===id} onClick={()=>open(id)}>{sections.find(s=>s[0]===id)![1]}</button>)}</div>}
            <p>{title[2]}</p></header>
          {['identity','voice','genes','history','cultivation'].includes(section) || busy ? <SessionChoice sessionId={sessionId} setSessionId={setSessionId} disabled={busy} /> : null}
          <Confirmations sessionId={sessionId} active={draftSections.includes(section) || section === 'voice' || busy} busy={busy} />
          {message && <p role={failed?'alert':'status'} className="soul-notice">{message}</p>}
          {(visited.includes('identity') || visited.includes('voice')) && <div hidden={!(section === 'identity' || section === 'voice')}><PersonaEditor {...props} designMode={section === 'voice'} onDirtyChange={setDirty}/></div>}
          {visited.filter(id => id === section || draftSections.includes(id)).map(id=><div key={id} hidden={id!==section}>
            {id==='autopatch'?<AutoPatchCard patches={patches}/>:
             id==='overview'?<Overview open={open}/>:id==='growth'?<Growth/>:id==='identity'?null:id==='genes'?<Genes {...props}/>:id==='rhythm'?<Rhythm sessionId={sessionId}/>:id==='memory'?<Memory/>:id==='herview'?<HerView/>:id==='learning'?<Learning/>:id==='mother'?<Mother/>:id==='team'?<Team/>:id==='voice'?<VoiceAppearance/>:id==='pet'?<DesktopPet/>:id==='cultivation'?<Cultivation sessionId={sessionId}/>:<History {...props}/>}
          </div>)}
        </main>
      </div>
    </div>
  </div>
}
