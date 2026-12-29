import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { snapshot, resolveOriginal } from './dynamic-snapshot.mjs'

const age=90*86400000
const valid=e=>e && /^[a-zA-Z0-9_-]{1,128}$/.test(e.id||'') && Number.isSafeInteger(e.ts)
export function createCenter(ctx) {
  const {workspace,file,now=Date.now,limit=5000}=ctx
  let db
  function open() {
    if(db) return db
    mkdirSync(dirname(file),{recursive:true})
    const conn=new DatabaseSync(file)
    try {
      conn.exec(`PRAGMA foreign_keys=ON;
        CREATE TABLE IF NOT EXISTS events (
          seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, ts INTEGER,
          historical INTEGER, data TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS by_time ON events(ts);
        CREATE INDEX IF NOT EXISTS by_alert_run ON events(json_extract(data,'$.issues[0].runId'));
        CREATE TABLE IF NOT EXISTS seen (
          actor TEXT, id TEXT REFERENCES events(id) ON DELETE CASCADE,
          flag INTEGER, PRIMARY KEY(actor,id));`)
      db=conn
      return db
    } catch(e) { conn.close(); throw e }
  }
  function trim() {
    open().prepare('DELETE FROM events WHERE ts < ?').run(now()-age)
    db.prepare('DELETE FROM events WHERE seq IN (SELECT seq FROM events ORDER BY ts DESC,seq DESC LIMIT -1 OFFSET ?)').run(limit)
  }
  function append(e,historical=false) {
    if(!valid(e) || (e.workspace && e.workspace!==workspace) || e.ts<now()-age) return null
    const existing=open().prepare('SELECT data FROM events WHERE id=?').get(e.id)
    if(existing) return {...JSON.parse(existing.data),exists:true}
    const row=snapshot(e,ctx)
    // The legacy agent directory can be shared. Never import an unscoped orphan.
    if(!e.workspace && historical && row.summaryOnly) return null
    db.prepare('INSERT INTO events(id,ts,historical,data) VALUES(?,?,?,?)').run(e.id,e.ts,+historical,JSON.stringify(row))
    trim()
    return row
  }
  // Replace the snapshot only: keep seq, historical and every actor's read flag.
  function enrich(e,old) {
    if(e.workspace!==workspace || e.ts!==old.ts || old.finalReport) return
    if(e.kind==='run') {
      if(!old.summaryOnly || old.sessionId!==e.sessionId || !['companion','run'].includes(old.source)) return
      if(old.runId && e.key!=='run:'+old.runId) return
    } else if(e.kind!=='watchdog' || !old.incidentId || old.incidentId!==e.incidentId) return
    const next=snapshot(e,ctx)
    if(old.issues?.length && (old.issues[0].runId!==next.issues?.[0]?.runId ||
       old.issues[0].sessionId!==next.issues[0].sessionId)) return
    if(next.summaryOnly || (e.kind==='watchdog' && (!next.images || old.images && next.status==='暂无恢复证据'))) return
    if(JSON.stringify(next)!==JSON.stringify(old))
      db.prepare('UPDATE events SET data=? WHERE id=?').run(JSON.stringify(next),old.id)
  }
  function refreshRun(run) {
    if(!run.id || !run.sessionId || run.kind==='internal') return
    const hits=open().prepare("SELECT data FROM events WHERE json_extract(data,'$.issues[0].runId')=? AND ts>=?").all(run.id,now()-age)
    for(const hit of hits) {
      const old=JSON.parse(hit.data)
      if(old.issues[0].sessionId!==run.sessionId || old.issues.length!==1) continue
      enrich({workspace,id:old.id,ts:old.ts,kind:'watchdog',incidentId:old.incidentId},old)
    }
  }
  function importEvents(events) {
    const stats={imported:0,exists:0,summary:0,skipped:0}
    for(const e of events) {
      if(!valid(e) || (e.workspace && e.workspace!==workspace)) { stats.skipped++; continue }
      const row=append(e,!(e.workspace===workspace && e.historyFailed))
      if(!row) stats.skipped++
      else if(row.exists) {
        stats.exists++
        const {exists,...old}=row
        enrich(e,old)
      }
      else { stats.imported++; if(row.summaryOnly) stats.summary++ }
    }
    return stats
  }
  const query=`SELECT seq,data,coalesce(flag,historical) AS seen FROM events e
    LEFT JOIN seen s ON s.id=e.id AND s.actor=? WHERE ts>=?`
  const unpack=({seq,data,seen})=>({...JSON.parse(data),seq,read:!!seen})
  function detail(actor,id) {
    const hit=open().prepare(query+' AND e.id=?').get(actor,now()-age,id)
    if(!hit) return null
    const row=unpack(hit)
    return {...row,original:resolveOriginal(row,ctx)}
  }
  function count(actor) {
    const r=open().prepare('SELECT max(seq) AS through,sum(1-seen) AS unread FROM ('+query+')').get(actor,now()-age)
    return {workspace,through:r.through||0,unread:r.unread||0}
  }
  function list(actor,{source,pending,unread,before}={}) {
    const groups=new Map(), items=[]
    const rows=open().prepare(query+' ORDER BY ts,seq').iterate(actor,now()-age)
    for(const hit of rows) {
      const r=unpack(hit)
      if((source && source!==r.source) || (pending && !r.pending)) continue
      let group=r.group && groups.get(r.group)
      if(!group || r.ts-group.first>600000) {
        group={first:r.ts,members:[],unread:0}
        items.push(group)
        if(r.group) groups.set(r.group,group)
      }
      const body=r.body.replace(/\s+/g,' ').trim()
      Object.assign(group,{id:r.id,seq:r.seq,ts:r.ts,source:r.source,title:r.title,
        body:body.length>420?body.slice(0,419)+'…':body,pending:r.pending})
      group.members.unshift({id:r.id,ts:r.ts,read:r.read})
      if(!r.read) group.unread++
    }
    const ordered=items.filter(g=>!unread||g.unread).sort((a,b)=>b.ts-a.ts||b.seq-a.seq)
    const start=before ? ordered.findIndex(g=>g.id===before)+1 : 0
    const page=ordered.slice(start,start+40)
    return {...count(actor),items:page,next:start+40<ordered.length?page.at(-1).id:null,reset:!!before&&!start}
  }
  function mark(actor,{id,read,through}) {
    if(Number.isSafeInteger(through) && through>=0 && through<=count(actor).through) {
      open().prepare('INSERT OR REPLACE INTO seen SELECT ?,id,1 FROM events WHERE seq<=? AND ts>=?').run(actor,through,now()-age)
    } else if(typeof id==='string' && typeof read==='boolean') {
      const result=open().prepare('INSERT OR REPLACE INTO seen SELECT ?,id,? FROM events WHERE id=? AND ts>=?').run(actor,+read,id,now()-age)
      if(!result.changes) return null
    } else return null
    return count(actor)
  }
  return {workspace,append,importEvents,refreshRun,detail,count,list,mark,close:()=>db?.close()}
}
