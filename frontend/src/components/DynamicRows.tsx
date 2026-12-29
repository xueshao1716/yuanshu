import { AlarmClock, Bell, Image, MessageCircle, MessagesSquare, ShieldCheck } from 'lucide-react'

export const sources = { watchdog:'电子狗', run:'对话任务', task:'定时任务', image:'后台出图', companion:'小语主动消息', system:'系统动态' }
const icons = { watchdog:ShieldCheck, run:MessagesSquare, task:AlarmClock, image:Image, companion:MessageCircle, system:Bell }
export type Row = {id:string; ts:number; title:string; body:string; source:keyof typeof sources; pending:boolean}
export type Group = Row & {unread:number; members:{id:string; ts:number; read:boolean}[]}
const when = (ts:number) => new Date(ts).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
const clock = (ts:number) => new Date(ts).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})

function days(items:Group[]) {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate()-1)
  const groups = new Map<string,Group[]>()
  for (const item of items) {
    const date = new Date(item.ts)
    const day = date.toDateString()
    const label = day === today.toDateString() ? '今天' : day === yesterday.toDateString() ? '昨天'
      : date.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'})
    if (!groups.has(label)) groups.set(label,[])
    groups.get(label)!.push(item)
  }
  return [...groups]
}

export default function DynamicRows({items,selected,mobile,pick}:{
  items:Group[]; selected?:string; mobile:boolean; pick:(id:string)=>void
}) {
  function row(g:Group) {
    const Icon = icons[g.source] || Bell
    return <div key={g.id} className="dynamic-row">
      <button aria-current={g.members.some(m=>m.id===selected)} onClick={()=>pick(g.id)}>
        {mobile && <i data-source={g.source}><Icon size={19}/></i>}
        <small>{sources[g.source]}{mobile && g.pending && <b>待处理</b>}
          {mobile ? <time>{clock(g.ts)}</time> : ' · '+when(g.ts)}
          {g.unread>0 && <em aria-label={g.unread+' 条未读'}>{mobile ? '' : g.unread+' 未读'}</em>}
        </small>
        <strong>{g.title}</strong><span>{g.body}</span>
      </button>
      {g.members.length>1 && <details><summary>查看全部 {g.members.length} 次</summary>
        {g.members.map(m=><button key={m.id} onClick={()=>pick(m.id)}>{when(m.ts)} {m.read?'':'· 未读'}</button>)}
      </details>}
    </div>
  }
  if (!mobile) return <>{items.map(row)}</>
  return <>{days(items).map(([day,rows])=><section key={day} className="dynamic-day">
    <h3>{day}</h3><div>{rows.map(row)}</div>
  </section>)}</>
}
