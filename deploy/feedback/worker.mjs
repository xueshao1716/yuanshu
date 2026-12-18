import {createHmac, timingSafeEqual} from 'node:crypto'
import {normalizeFeedback, describeReport, publicFeedbackInput} from '../../engine/feedback-analysis.mjs'

const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}})
const encoder=new TextEncoder()
const authorized=(request,secret)=>{
  const actual=encoder.encode(request.headers.get('authorization')||'')
  const expected=encoder.encode('Bearer '+secret)
  return actual.length===expected.length && timingSafeEqual(actual,expected)
}
async function read(request) {
  const reader=request.body?.getReader()
  if(!reader)return null
  const buffer=new Uint8Array(65536)
  let n=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if(n+value.length>buffer.length){
      await reader.cancel()
      throw new RangeError()
    }
    buffer.set(value,n)
    n+=value.length
  }
  return JSON.parse(new TextDecoder().decode(buffer.subarray(0,n)))
}

async function receive(request,{DB,SYNC_TOKEN}) {
  const data=normalizeFeedback(await read(request))
  if(!data)return json({error:'invalid_report'},400)
  const hash=value=>createHmac('sha256',SYNC_TOKEN).update(JSON.stringify(value)).digest('hex')
  const origin=hash(['ip',request.headers.get('cf-connecting-ip')||'unknown'])
  const event=data.env.eventId || data.ticketId
  const key=hash(data.installId && event
    ? [data.installId,event,describeReport(publicFeedbackInput(data,'')).signature]
    : [origin,data])
  const now=Date.now()
  // D1 batch 是一个事务。并发重试共享回执，先前已经确认的正文不会被重新写回。
  const [, ,receipt,limit]=await DB.batch([
    DB.prepare('DELETE FROM reports WHERE payload IS NULL AND received<?').bind(now-7*86400000),
    DB.prepare('INSERT OR IGNORE INTO reports SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM reports WHERE origin=? AND received>=?)<8 AND (SELECT COUNT(*) FROM reports)<10000')
      .bind(crypto.randomUUID(),key,origin,now,JSON.stringify(data),origin,now-43200000),
    DB.prepare('SELECT id FROM reports WHERE fingerprint=?').bind(key),
    DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE origin=? AND received>=?').bind(origin,now-43200000)
  ])
  const id=receipt.results[0]?.id
  if(id)return json({ok:true,id})
  return limit.results[0].n>=8 ? json({error:'rate_limited'},429) : json({error:'full'},503)
}

export default {
  async fetch(request,env) {
    const route=new URL(request.url).pathname
    if(request.method!=='POST'||!['/api/public/feedback','/pull','/ack'].includes(route))
      return json({error:'not_found'},404)
    if(!env.DB || typeof env.SYNC_TOKEN!=='string'||env.SYNC_TOKEN.length<32)
      return json({error:'unconfigured'},503)
    try{
      if(route==='/api/public/feedback')return await receive(request,env)
      if(!authorized(request,env.SYNC_TOKEN))return json({error:'unauthorized'},401)
      if(route==='/pull'){
        const rows=await env.DB.prepare('SELECT id,payload FROM reports WHERE payload IS NOT NULL ORDER BY received,rowid LIMIT 10').all()
        return json({ok:true,items:rows.results.map(row=>({id:row.id,data:JSON.parse(row.payload)}))})
      }
      const ids=(await read(request))?.ids
      if(!Array.isArray(ids)||!ids.length||ids.length>10||ids.some(id=>typeof id!=='string'||id.length!==36))
        return json({error:'invalid_ids'},400)
      await env.DB.batch(ids.map(id=>env.DB.prepare('UPDATE reports SET payload=NULL WHERE id=? AND payload IS NOT NULL').bind(id)))
      return json({ok:true})
    }catch(err){
      if(err instanceof SyntaxError)return json({error:'invalid_json'},400)
      if(err instanceof RangeError)return json({error:'too_large'},413)
      return json({error:'unavailable'},503)
    }
  }
}
