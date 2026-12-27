import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { mediaFailureNote } from './observations.mjs'

const unknown = '结果待核对，可能已计费。请先查看资产库，勿重复提交。'
const httpError = n => Number.isInteger(n) && n>=400 && n<=599
const fail = (status,message) => { throw Object.assign(new Error(message),{status}) }
const finish = (i,state,note='') => Object.assign(i,{state,note,ended:Date.now()})
const unsafe = /https?:|data:|[?&](sig|token)=|bearer\s|sk-[\w-]{8}|(?:key|token|password|secret|密钥)\s*[:=]/i
const report = () => console.warn('[出图] 任务记录不可用，已停止本轮派发')

// 每工作台一个独立文件。单进程内，批次的所有槽位由同一条 SQLite 写入提交。
export function createImageQueue({file,generate,notify,canDispatch=()=>true}) {
  mkdirSync(dirname(file),{recursive:true})
  const db=new DatabaseSync(file)
  db.exec('CREATE TABLE IF NOT EXISTS batches(id TEXT PRIMARY KEY,actor TEXT,request TEXT,digest TEXT,input TEXT,data TEXT,active INTEGER,UNIQUE(actor,request))')
  const live=new Map(), running=new Map(), volatile=new Map()
  // Only new automatic batches may switch. Restored batches stay on their recorded model.
  const alternatives=new WeakMap()
  let closed=false
  function get(id) {
    const b=live.get(id)
    if(!b) return JSON.parse(db.prepare('SELECT data FROM batches WHERE id=?').get(id)?.data||'null')
    const copy=structuredClone(b)
    let ahead=0
    for(const row of live.values()) {
      if(row===b) break
      ahead+=row.items.filter(i=>i.state==='queued').length
    }
    for(const i of copy.items) if(i.state==='queued') i.ahead=ahead++
    return copy
  }
  function list() {
    const recent=db.prepare('SELECT data FROM batches WHERE active=0 ORDER BY rowid DESC LIMIT 30').all()
    return [...Array.from(live.keys(),get).reverse(),...recent.map(r=>JSON.parse(r.data))]
  }
  function save(b) {
    const active=b.items.some(i=>!i.ended)
    db.prepare('UPDATE batches SET data=?,active=? WHERE id=?').run(JSON.stringify(b),+active,b.id)
    if(active) return
    live.delete(b.id)
    volatile.delete(b.id)
    Promise.resolve().then(()=>notify?.(structuredClone(b))).catch(()=>{})
  }
  function inputFor(id) {
    return volatile.get(id) || JSON.parse(db.prepare('SELECT input FROM batches WHERE id=?').get(id)?.input||'null')
  }
  function submit(actor,input,others=[]) {
    const {requestId,source,modelId,provider,size,count=1,position}=input
    if(!actor || !/^[\w:-]{1,160}$/.test(requestId||'') || !Number.isInteger(count) || count<1 || count>6 || !input.prompt?.trim())
      fail(400,'请检查出图参数，单批限 1 至 6 张')
    const digest=createHash('sha256').update(JSON.stringify(Object.entries(input).sort(([a],[b])=>a.localeCompare(b)))).digest('hex')
    const prev=db.prepare('SELECT id,digest FROM batches WHERE actor=? AND request=?').get(actor,requestId)
    if(prev) {
      if(prev.digest!==digest) fail(409,'请求编号已用于另一组参数')
      return get(prev.id)
    }
    if(live.size>=32) fail(429,'出图队列已满，请稍后再试')
    const id=randomUUID(), created=Date.now()
    const b={id,requestId,source,position,size,provider,modelId,created,
      items:Array.from({length:count},(_,slot)=>({slot,state:'queued'}))}
    const json=JSON.stringify(input)
    const persist=!unsafe.test(json) && json.length<=20000 && (!input.image || /^生成物\/[^?#]+$/.test(input.image))
    db.prepare('INSERT INTO batches VALUES(?,?,?,?,?,?,1)').run(id,actor,requestId,digest,persist?json:null,JSON.stringify(b))
    if(!persist) volatile.set(id,input)
    if(others.length) alternatives.set(b,others)
    live.set(id,b)
    schedule()
    return get(id)
  }
  function cancel(id,slot) {
    const b=live.get(id)
    if(!b) return get(id)
    if(slot!=null && (!Number.isInteger(slot)||!b.items[slot])) fail(400,'图片序号不存在')
    for(const i of b.items) {
      if(i.ended || (slot!=null && i.slot!==slot)) continue
      if(i.state==='queued') finish(i,'cancelled')
      else {
        i.state='stopping'
        running.get(i)?.abort()
      }
    }
    save(b)
    return get(id)
  }
  function schedule() { queueMicrotask(()=>{try { pump() } catch { report() }}) }
  function pump() {
    if(closed) return
    for(const b of live.values()) {
      for(const i of b.items) {
        if(running.size>=3) return
        if(i.state!=='queued') continue
        const input=inputFor(b.id)
        const actor=db.prepare('SELECT actor FROM batches WHERE id=?').get(b.id).actor
        if(!input || !canDispatch(actor)) {
          finish(i,'failed',input?'授权已撤销，未发送':'重启后缺少原始输入，未发送')
          save(b)
          continue
        }
        i.state='running'
        i.started=Date.now()
        save(b) // 不在写入前启动任何可能计费的操作
        const controller=new AbortController()
        running.set(i,controller)
        work(b,i,input,controller.signal,actor).catch(report)
      }
    }
  }
  async function dispatch(b,input,ctx,actor) {
    for(;;) {
      ctx.signal.throwIfAborted()
      const {provider,modelId}=b
      const current=()=>provider===b.provider && modelId===b.modelId
      const authorize=()=>{
        if(!canDispatch(actor)) throw Object.assign(Error('revoked'),{code:'IMAGE_REVOKED'})
      }
      authorize()
      const beforeDispatch=()=>{
        authorize()
        if(!current()) throw Object.assign(Error('stale'),{code:'IMAGE_MODEL_MISSING'})
        alternatives.delete(b)
      }
      try {
        return await generate({...input,provider,modelId},{...ctx,beforeDispatch})
      } catch(e) {
        if(e?.code!=='IMAGE_MODEL_MISSING'||closed||ctx.signal.aborted) throw e
        // Other slots may already have advanced the same batch during our catalog read.
        if(!current()) continue
        const next=alternatives.get(b)?.shift()
        if(!next) throw e
        Object.assign(b,next)
        save(b)
      }
    }
  }
  async function work(b,i,input,signal,actor) {
    const phase=state=>{
      alternatives.delete(b)
      if(!closed && !signal.aborted) { i.state=state; save(b) }
    }
    try {
      const r=await dispatch(b,input,{signal,phase,slot:i.slot},actor)
      if(!/^生成物\/(?!.*\.\.)[^?#:\\]+\.(png|jpg|jpeg|webp|gif|avif)$/i.test(r?.file||''))
        finish(i,'failed','未保存到本地，请检查磁盘空间和资产库，勿重复付费')
      else {
        Object.assign(i,{file:r.file,width:r.width,height:r.height,late:signal.aborted})
        finish(i,'done',r.note)
      }
    } catch(e) {
      if(e?.paused) finish(i,'failed','媒体通道暂停，未发送')
      else if(e?.code==='IMAGE_REVOKED') finish(i,'failed','授权已撤销，未发送')
      else if(e?.code==='IMAGE_MODEL_MISSING') finish(i,'failed','绘图模型不可用，当前账号目录没有该型号，未发送。请重新选择模型')
      else if(e?.code==='IMAGE_CATALOG_UNAVAILABLE') {
        const status=httpError(e.catalogStatus)?'（HTTP '+e.catalogStatus+'）':''
        finish(i,'failed','无法核对模型目录'+status+'，未发送。请检查通道连接或授权')
      }
      else if(httpError(e?.status)) {
        const rejected=e.status<500 && e.status!==408
        finish(i,rejected?'failed':'unknown',mediaFailureNote(e.status)+(rejected?'':unknown))
      }
      else if(e?.code==='IMAGE_INPUT') finish(i,'failed','模型未配置或参考图不可用，未发送')
      else finish(i,'unknown',unknown)
    } finally {
      running.delete(i)
      if(!closed) { save(b); schedule() }
    }
  }
  for(const row of db.prepare('SELECT data FROM batches WHERE active=1 ORDER BY rowid').all()) {
    const b=JSON.parse(row.data)
    live.set(b.id,b)
    const ready=!!inputFor(b.id)
    for(const i of b.items) {
      if(i.ended) continue
      if(i.state!=='queued') finish(i,'unknown',unknown)
      else if(!ready) finish(i,'failed','重启后缺少原始输入，未发送')
    }
    save(b)
  }
  schedule()
  function retryInput(actor,id) {
    if(!db.prepare('SELECT 1 FROM batches WHERE actor=? AND id=?').get(actor,id)) return null
    const input=inputFor(id)
    if(!input) return null
    const {provider,modelId}=get(id)
    return {...input,provider,modelId}
  }
  return {get,list,submit,cancel,retryInput,close(){
    if(closed) return
    closed=true
    for(const c of running.values()) c.abort()
    db.close()
  }}
}
