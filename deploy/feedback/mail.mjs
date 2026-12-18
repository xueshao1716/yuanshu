import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'
import { htmlToText } from 'html-to-text'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { atomicWriteJson } from '../../engine/atomic-io.mjs'
import { enqueueFeedback } from '../../engine/feedback-intake.mjs'

const digest=value=>createHash('sha256').update(value).digest('hex')
const MAX_SIZE=2*1024*1024
const clean=value=>String(value||'').replace(/[\x00-\x1f\x7f]/g,' ').trim()
function report(subject,text,address='',env={}) {
  const headline=clean(subject)||'无主题反馈'
  const idea=/建议|希望|需求|feature request/i.test(headline)
  const question=/咨询|请问|如何|怎么使用/.test(headline)
  return {type:idea||question?'idea':'bug',title:('[邮件] '+(question?'[咨询] ':'')+headline).slice(0,120),
    detail:text.trim().slice(0,8000),contact:clean(address).slice(0,200),env}
}
function diagnostics(files,text) {
  const file=files.find(a=>/^(?:yuanshu-)?diagnostics\.json$/i.test(a.filename) && a.size<=32768)
  let data
  try{if(file)data=JSON.parse(file.content.toString('utf8'))}catch{}
  const env={}
  const version=String(data?.version||text.match(/(?:版本|version)\s*[:：]?\s*v?(\d+\.\d+\.\d+)/i)?.[1]||'')
  if(/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version))env.version=version
  const platform=String(data?.platform||text.match(/\b(win32|windows|linux|darwin|macos|android|ios)\b/i)?.[1]||'').toLowerCase()
  if(/^(win32|windows|linux|darwin|macos|android|ios)$/.test(platform))
    env.platform=({windows:'win32',macos:'darwin'})[platform]||platform
  if(/^[0-9a-f]{7,40}$/i.test(data?.commit))env.commit=data.commit
  if(Number.isSafeInteger(data?.exitCode))env.exitCode=data.exitCode
  return env
}
export async function parseMail(source) {
  const mail=await simpleParser(source,{skipImageLinks:true,skipTextToHtml:true,skipHtmlToText:true})
  const plain=mail.text || (mail.html && mail.html.length<=256*1024 && htmlToText(mail.html,{
    selectors:[{selector:'img',format:'skip'}],limits:{maxDepth:50,maxChildNodes:1000}
  }))
  const text=(plain||'（请在专用邮箱查看原信）').slice(0,7400)
  const files=mail.attachments||[]
  const note=files.length?'\n\n原信有 '+files.length+' 个附件，请在专用邮箱查看。':''
  return report(mail.subject,text+note,mail.from?.value?.[0]?.address,diagnostics(files,mail.subject+'\n'+text))
}

function cursor(file,validity){
  let previous
  try{previous=JSON.parse(fs.readFileSync(file,'utf8'))}
  catch(e){if(e.code==='ENOENT')return 0;throw e}
  if(!Number.isSafeInteger(previous.last)||previous.last<0)throw Error('无法读取邮件进度')
  return previous.validity===validity?previous.last:0
}

export async function syncMailbox({root,account,client,save=enqueueFeedback}) {
  const {host,user,pass}=account
  if(!host||!user||!pass)throw Error('专用邮箱配置不完整')
  const accountId=digest(host+'\n'+user)
  const file=path.join(root,'feedback','mail-'+accountId+'.json')
  if(!client){
    client=new ImapFlow({host,port:993,secure:true,auth:{user,pass},logger:false,
      clientInfo:{name:'Yuanshu',version:'1.0'},disableAutoIdle:true,
      connectionTimeout:15000,greetingTimeout:15000,socketTimeout:30000})
    client.on('error',()=>client.close())
  }
  try{
    await client.connect()
    const mailbox=await client.mailboxOpen('INBOX',{readOnly:true})
    if(!mailbox.uidValidity)throw Error('缺少邮箱编号')
    const validity=String(mailbox.uidValidity)
    const last=cursor(file,validity)
    if(mailbox.uidNext<=last+1)return 0
    const found=await client.search({uid:(last+1)+':*'},{uid:true})
    if(!Array.isArray(found))throw Error('邮箱查询失败')
    const ids=found.filter(id=>Number.isSafeInteger(id)&&id>last).sort((a,b)=>a-b).slice(0,10)
    for(const uid of ids){
      const meta=await client.fetchOne(uid,{size:true,envelope:true},{uid:true})
      if(meta?.uid!==uid || !Number.isSafeInteger(meta.size))throw Error('无法确认邮件大小')
      const subject=meta.envelope?.subject
      const address=meta.envelope?.from?.[0]?.address
      let receipt=accountId+'-'+validity+'-'+uid
      let body
      if(meta.size>MAX_SIZE)body=report(subject,'原信过大，请在专用邮箱查看。',address)
      else {
        const msg=await client.fetchOne(uid,{source:{start:0,maxLength:MAX_SIZE}},{uid:true})
        if(msg?.uid!==uid||!msg.source||msg.source.length!==meta.size)throw Error('邮件未完整读取')
        receipt=digest(accountId+'-'+digest(msg.source))
        try{body=await parseMail(msg.source)}
        catch{body=report(subject,'无法解析原信，请在专用邮箱查看。',address)}
      }
      if(!await save(root,'mail',receipt,body))throw Error('邮件未保存')
      atomicWriteJson(file,{validity,last:uid})
    }
    return ids.length
  } finally {await client.logout().catch(()=>client.close())}
}
