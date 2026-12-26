export function dynamicRoutes({center,actorOf,json,readBody}) {
  const route=(method,path,run)=>[method,'/api/dynamics'+path,async(res,req,url)=>{
    const data=method==='POST'?await readBody(req):Object.fromEntries(url.searchParams)
    const actor=actorOf(req)
    if(!actor) return json(res,403,{error:'无权查看动态'})
    if((path==='/detail'||path==='/read'||data.workspace) && data.workspace!==center.workspace)
      return json(res,409,{error:'工作台不匹配，请切回原工作台'})
    try {
      const value=run(actor,data)
      return value?json(res,200,value):json(res,404,{error:'动态不存在或已过期'})
    } catch { return json(res,503,{error:'动态历史暂不可用，请重试'}) }
  }]
  return [
    route('GET','',(actor,q)=>center.list(actor,{...q,unread:q.unread==='1',pending:q.pending==='1'})),
    route('GET','/count',actor=>center.count(actor)),
    route('GET','/detail',(actor,q)=>center.detail(actor,q.id||'')),
    route('POST','/read',(actor,b)=>center.mark(actor,b))
  ]
}
