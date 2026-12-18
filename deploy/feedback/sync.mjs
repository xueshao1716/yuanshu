import path from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {atomicWriteJson} from '../../engine/atomic-io.mjs'
import {pullCloud} from './cloud.mjs'
import {syncMailbox} from './mail.mjs'

export function settings(env) {
  const {YUANSHU_CWD:root,YUANSHU_FEEDBACK_CLOUD_URL:base,YUANSHU_FEEDBACK_SYNC_TOKEN:token,
    YUANSHU_FEEDBACK_MAIL_USER:user,YUANSHU_FEEDBACK_MAIL_PASS:pass,YUANSHU_FEEDBACK_MAIL_HOST:custom}=env
  const options={root}
  if(!base&&!token&&!user&&!pass&&!custom)return options
  if(!root||!path.isAbsolute(root)||env.YUANSHU_INTAKE_FORWARD_URL)throw Error('请指定同机工作空间并关闭转交')
  if(base||token){
    if(!base||!token||token.length<32)throw Error('请检查云端配置')
    options.cloud={base,token}
  }
  if(user||pass||custom){
    const domain=user?.split('@')[1]?.toLowerCase()
    const host=custom||({'qq.com':'imap.qq.com','163.com':'imap.163.com','126.com':'imap.126.com'})[domain]
    if(!domain||!pass||typeof host!=='string'||!/^[a-z0-9.-]+$/i.test(host))throw Error('请检查专用邮箱配置')
    options.account={host,user,pass}
  }
  return options
}

export async function syncOnce({root,cloud,account},services={cloud:pullCloud,mail:syncMailbox}) {
  const status={}
  async function run(name,params) {
    try {
      const count=await services[name]({root,...params})
      status[name]={ok:true,count,at:Date.now()}
    } catch {
      // 不把可能含有认证信息或原信内容的第三方异常写入日志。
      status[name]={ok:false,at:Date.now()}
    }
  }
  await Promise.all([cloud&&run('cloud',cloud),account&&run('mail',{account})])
  if(Object.keys(status).length)atomicWriteJson(path.join(root,'feedback','sync-status.json'),status)
  return status
}

async function main() {
  const options=settings(process.env)
  if(!options.account&&!options.cloud){
    console.log('反馈同步未配置，未连接外部服务。')
    return
  }
  const watch=process.argv.includes('--watch')
  do {
    const status=await syncOnce(options)
    for(const [name,state] of Object.entries(status)){
      console.log(new Date(state.at).toISOString(),name,state.ok?'本轮处理 '+state.count+' 条':'同步失败，请检查配置、网络和工作空间')
      if(!watch&&!state.ok)process.exitCode=1
    }
    if(watch)await delay(5*60000)
  }while(watch)
}
if(import.meta.main)main().catch(()=>{
  console.error('反馈同步未能运行，请检查专用配置和工作空间权限。')
  process.exitCode=1
})
