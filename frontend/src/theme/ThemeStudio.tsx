import { useEffect, useState, useSyncExternalStore } from 'react'
import { api } from '../api'
import { currentScene, observeScene, previousScene, rememberScene, saveScene, sceneArt } from './scene'
import { portraits } from '../components/HomeArtwork'
import { prepareArt } from './pack-art'
import { validatePack } from '../../../shared/theme-schema.mjs'
import { presets, briefs } from './presets.mjs'
import { packBackdrop, type ThemePack } from './pack'
import PackEditor from './PackEditor'
import './studio-packs.css'

const post = (body:object) => api<{packs:ThemePack[];pack:ThemePack}>('/api/theme-packs',{method:'POST',body,timeoutMs:60000})
function download(p:ThemePack) {
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([JSON.stringify(validatePack(p),null,2)],{type:'application/json'}))
  a.href=url
  a.download=p.name+'.ystheme'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export default function ThemeStudio({tab,open}:{tab:string;open:(value:string)=>void}) {
  const active=useSyncExternalStore(observeScene,currentScene)
  const [packs,setPacks]=useState<ThemePack[]>([])
  const [draft,edit]=useState<ThemePack>(()=>active.pack || presets[0])
  const [brief,describe]=useState(active.pack?.name || briefs[0])
  const [previous,setPrevious]=useState(previousScene)
  const [busy,lock]=useState(false)
  const [status,say]=useState('')
  const [error,fail]=useState('')
  useEffect(()=>{
    let alive=true
    api<{packs:ThemePack[]}>('/api/theme-packs').then(r=>{
      if(alive) setPacks(r.packs.map(validatePack))
    }).catch(()=>{if(alive) fail('无法读取个人主题库，仍可使用内置配色。')})
    return ()=>{alive=false}
  },[])
  const run=async (job:()=>Promise<void>)=>{
    if(busy)return
    lock(true);say('');fail('')
    try {await job()} catch(e) {fail(e instanceof Error?e.message:'操作失败，请重试')}
    finally {lock(false)}
  }
  const preview=(p:ThemePack, description=p.name)=>{
    edit(validatePack(p));describe(description);say('');fail('');open('主题工坊')
  }
  const apply=(pack:ThemePack)=>run(async()=>{
    pack=validatePack(pack)
    if (active.mode!=='scene' || JSON.stringify(active.pack)!==JSON.stringify(pack)) {
      rememberScene(active)
      setPrevious(active)
    }
    try { await saveScene({...active,mode:'scene',motion:pack.motion,pack}) }
    catch {throw new Error('仅本机生效，请确认服务端版本并重试')}
    say('已应用 · '+pack.name)
  })
  const copyScene=()=>run(async()=>{
    const reading=active.scene==='reading'
    const copy=async (url:string)=>{
      const response=await fetch(url)
      if(!response.ok) throw new Error('无法读取内置场景，请刷新后重试')
      return (await prepareArt(await response.blob())).art
    }
    const desktop=await copy(sceneArt(active))
    const mobile=await copy(portraits[active.scene][active.style])
    preview({
      version:1,name:(reading?'窗边晚读':'星海相遇')+' · 副本',step:.045,material:'glass',
      motion:active.motion,tone:'dark',desktop,mobile,
      light:reading?{bg:'#fbf4e9',text:'#362119',accent:'#89461f'}:{bg:'#f2f7fb',text:'#14293e',accent:'#175d88'},
      dark:reading?{bg:'#2e211c',text:'#fff7e9',accent:'#f8c789'}:{bg:'#0c2035',text:'#f2f6fb',accent:'#f0d297'}
    })
  })
  function gallery(title:string, list:ThemePack[], builtin=false) {
    if(!list.length)return null
    return <section className="mb-6"><h3>{title}</h3>
      <div className="ys-pack-grid">{list.map((p,i)=>
        <article key={p.name}>
          <button className="ys-pack-tile" onClick={()=>preview(p,builtin?briefs[i]:p.name)} style={{background:packBackdrop(p),color:p[p.tone].text}}>
            {(p.desktop || p.mobile) && <img src={p.desktop || p.mobile} alt=""/>}
            <span style={{background:p[p.tone].bg}}>{p.name}</span>
          </button>
          <div className="ys-pack-row">
            <button onClick={()=>apply(p)}>应用</button>
            <button onClick={()=>preview(p,builtin?briefs[i]:p.name)}>编辑</button>
            <button onClick={()=>run(async()=>download(p))}>导出</button>
            {!builtin && <button onClick={()=>{if(confirm('从主题库移除「'+p.name+'」？当前外观不变。'))
              run(async()=>setPacks((await post({action:'delete',name:p.name})).packs))}}>移除</button>}
          </div>
        </article>)}</div>
    </section>
  }
  return <fieldset disabled={busy} className="ys-packs" hidden={tab!=='我的主题' && tab!=='主题工坊'}>
    <div className="ys-pack-row mb-3">
      <label className="ys-import">导入 .ystheme<input type="file" accept=".ystheme,application/json" onChange={e=>{
        const file=e.target.files?.[0]; e.target.value=''
        if(file)run(async()=>{
          if(file.size>1700000) throw new Error('主题包过大')
          preview(JSON.parse(await file.text()))
        })
      }}/></label>
      {active.pack && <button onClick={()=>preview(active.pack!)}>编辑当前</button>}
      {active.mode==='scene' && !active.pack && <button onClick={copyScene}>基于当前场景新建</button>}
      {previous && <button onClick={()=>run(async()=>{
        await saveScene(previous)
        rememberScene();setPrevious(undefined);say('已恢复上次外观')
      })}>恢复上次外观</button>}
      <span role="status">{busy?'处理中…':status}</span>
      {error && <span role="alert">{error}</span>}
    </div>
    {tab==='我的主题' ? <>
      {gallery('已收藏',packs)}
      {gallery('内置配色',presets,true)}
    </> : <>
      <PackEditor pack={draft} edit={edit} brief={brief} describe={describe} locked={busy} run={run}
        design={()=>run(async()=>{
          const {pack}=await post({action:'design',brief})
          edit({...draft,...validatePack(pack)});say('配色已生成，尚未应用')
        })}/>
      <div className="ys-pack-row mt-4">
        <button className="btn-primary" onClick={()=>apply(draft)}>应用主题</button>
        <button onClick={()=>run(async()=>{
          const result=await post({action:'save',pack:validatePack(draft)})
          setPacks(result.packs);say('已存到我的主题')
        })}>另存到我的主题</button>
        <button onClick={()=>run(async()=>download(draft))}>导出</button>
        <button onClick={()=>open('我的主题')}>返回</button>
      </div>
    </>}
  </fieldset>
}
