import { enqueueFeedback } from '../../engine/feedback-intake.mjs'

export async function pullCloud({root,base,token,request=fetch,save=enqueueFeedback}) {
  const url=new URL(base)
  if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash||!token||token.length<32)
    throw Error('无效的云端设置')
  async function post(route,body) {
    const res=await request(url.origin+route,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)})
    if(!res.ok)throw Error('同步失败 HTTP '+res.status)
    const result=await res.json()
    if(result?.ok!==true)throw Error('云端没有确认')
    return result
  }
  const {items}=await post('/pull',{})
  if(!Array.isArray(items)||items.length>10)throw Error('无效的云端响应')
  const ids=[]
  for(const {id,data} of items) {
    if(typeof id!=='string'||id.length!==36||!await save(root,'cloud',id,data))throw Error('同步未保存')
    ids.push(id)
  }
  if(ids.length)await post('/ack',{ids})
  return ids.length
}
