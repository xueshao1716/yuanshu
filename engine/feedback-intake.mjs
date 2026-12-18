// 接收进程只写队列，工作台是 inbox.json 的唯一写入者。
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { publicFeedbackInput, describeReport, normalizeFeedback as normalize } from './feedback-analysis.mjs'

const database = root => path.join(root,'feedback','intake.sqlite')
// 仅投影固定状态码。状态文件中的扩展字段和队列正文都不发送给界面。
export function intakeAlerts(root, now=Date.now()) {
  const alerts=[]
  const file=path.join(root,'feedback','sync-status.json')
  if(fs.existsSync(file)) {
    try {
      const state=JSON.parse(fs.readFileSync(file,'utf8'))
      for(const channel of ['mail','cloud']) {
        const item=state[channel]
        if(!item)continue
        if(item.ok!==true)alerts.push(channel+'-failed')
        else if(!Number.isFinite(item.at)||now-item.at>15*60000)alerts.push(channel+'-stale')
      }
    }catch{alerts.push('unknown')}
  }
  if(fs.existsSync(database(root))) {
    let db
    try {
      const {DatabaseSync}=createRequire(import.meta.url)('node:sqlite')
      db=new DatabaseSync(database(root),{readOnly:true})
      if(db.prepare('SELECT 1 FROM intake WHERE payload IS NOT NULL AND received<? LIMIT 1').get(now-5*60000))
        alerts.push('queue')
    }catch{if(!alerts.includes('unknown'))alerts.push('unknown')}
    finally{db?.close()}
  }
  return alerts
}
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const maxBytes = 65536
function open(root) {
  fs.mkdirSync(path.dirname(database(root)),{recursive:true,mode:0o700})
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')
  const db = new DatabaseSync(database(root))
  try {
    db.exec('PRAGMA busy_timeout=1000; CREATE TABLE IF NOT EXISTS intake ('+
      'id TEXT PRIMARY KEY, fingerprint TEXT UNIQUE, origin TEXT, received INTEGER, payload TEXT);'+
      'CREATE INDEX IF NOT EXISTS by_origin ON intake(origin,received)')
    return db
  } catch (e) { db.close(); throw e }
}

function accept(db,data,origin,receipt) {
  const now=Date.now()
  const event=data.env.eventId || data.ticketId
  const fingerprint=receipt ? digest([origin,receipt]) : digest(data.installId && event
    ? [data.installId,event,describeReport(publicFeedbackInput(data,'')).signature]
    : [origin,data])
  function insert() {
    db.prepare('DELETE FROM intake WHERE payload IS NULL AND received<?').run(now-7*86400000)
    const old=db.prepare('SELECT id FROM intake WHERE fingerprint=?').get(fingerprint)
    if (old) return [200,{ok:true,id:old.id}]
    if (!receipt && db.prepare('SELECT count(*) n FROM intake WHERE origin=? AND received>=?').get(origin,now-43200000).n>=8)
      return [429,{error:'rate_limited'}]
    if (db.prepare('SELECT count(*) n FROM intake').get().n>=10000) return [503,{error:'full'}]
    const id=randomUUID()
    if (!data.installId || !event) {
      const short = receipt ? fingerprint.slice(0,32) : id
      data.installId ||= 'intake-'+short
      data.ticketId ||= short
    }
    db.prepare('INSERT INTO intake VALUES(?,?,?,?,?)').run(id,fingerprint,origin,now,JSON.stringify(data))
    return [200,{ok:true,id}]
  }
  db.exec('BEGIN IMMEDIATE')
  try {
    const result=insert()
    db.exec('COMMIT')
    return result
  } catch (e) { db.exec('ROLLBACK'); throw e }
}

// 仅供本机受信任的同步程序调用。每个来源独立去重，公网请求不得指定来源和回执。
export function enqueueFeedback(root,source,receipt,body) {
  const data=normalize(body)
  if(!data || !['cloud','mail'].includes(source) || typeof receipt!=='string' || !receipt.trim())
    throw Error('无效的外部报告')
  const db=open(root)
  try {
    const [status,result]=accept(db,data,source,receipt)
    if(status!==200 || !result.id)throw Error('本地收件队列不可用')
    return result.id
  } finally { db.close() }
}

export function createIntakeServer(root) {
  const db=open(root)
  const server=http.createServer({requestTimeout:15000,headersTimeout:10000},async (req,res)=>{
    const send=(status,body)=>{
      res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'})
      res.end(JSON.stringify(body))
    }
    if(req.method==='GET' && req.url==='/health') return send(200,{ok:true})
    if(req.method!=='POST'||req.url!=='/api/public/feedback')return send(404,{error:'not_found'})
    let size=0, chunks=[]
    try {
      for await(const chunk of req) {
        size+=chunk.length
        if(size>maxBytes) return send(413,{error:'too_large'})
        chunks.push(chunk)
      }
      const data=normalize(JSON.parse(Buffer.concat(chunks).toString()))
      if(!data) return send(400,{error:'invalid_report'})
      const origin=digest(req.socket.remoteAddress)
      send(...accept(db,data,origin))
    } catch(e) {
      if(e instanceof SyntaxError) return send(400,{error:'invalid_json'})
      send(503,{error:'storage_unavailable'})
    }
  })
  server.once('close',()=>db.close())
  return server
}

// 写入成功再清正文。中间崩溃由工作台的设备号、事件号和签名去重。
const pending=db=>db.prepare('SELECT id,payload FROM intake WHERE payload IS NOT NULL ORDER BY rowid LIMIT 10').all()
const confirm=(db,id)=>db.prepare('UPDATE intake SET payload=NULL WHERE id=?').run(id)
export function importIntake(root,store) {
  if(!fs.existsSync(database(root)))return 0
  const db=open(root)
  try {
    const rows=pending(db)
    for(const row of rows) {
      const saved=store.add(publicFeedbackInput(JSON.parse(row.payload),''))
      if(!saved.item?.id) throw Error('反馈入箱失败')
      confirm(db,row.id)
    }
    return rows.length
  } finally { db.close() }
}
export async function forwardIntake(root,endpoint,request=fetch) {
  const target=new URL(endpoint)
  if(target.protocol!=='https:' || target.username || target.password) throw Error('转交地址须使用 HTTPS')
  const db=open(root)
  try {
    const rows=pending(db)
    for(const row of rows) {
      const res=await request(target,{method:'POST',body:row.payload,redirect:'error',
        headers:{'content-type':'application/json'},signal:AbortSignal.timeout(15000)})
      const ack=res.ok && await res.json()
      if(ack?.ok!==true || typeof ack.id!=='string'||!ack.id.trim())throw Error('未确认入箱')
      confirm(db,row.id)
    }
    return rows.length
  } finally { db.close() }
}
