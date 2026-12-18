import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createFeedbackStore } from '../../engine/feedback.mjs'
import { importIntake } from '../../engine/feedback-intake.mjs'
import { syncMailbox, parseMail } from './mail.mjs'
const encoded=text=>Buffer.from(text).toString('base64')
const source=Buffer.from([
  'From: Tester <reader@example.org>', 'Message-ID: <a@example.org>',
  'Subject: =?UTF-8?B?'+encoded('建议 增加导出按钮')+'?=',
  'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary=sep','',
  '--sep','Content-Type: text/plain; charset=utf-8','Content-Transfer-Encoding: base64','',
  encoded('这是正文\n文件收集链接 https://example.org/share'),
  '--sep','Content-Type: application/json','Content-Disposition: attachment; filename="diagnostics.json"','',
  '{"version":"2.244.12","platform":"linux","secret":"private"}',
  '--sep','Content-Type: application/octet-stream','Content-Disposition: attachment; filename="payload.exe"','',
  'ignored executable','--sep--',''
].join('\r\n'))
const account={user:'bugs@example.org',host:'imap.example.org',pass:'dummy'}
function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-mail-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const calls=[]
  const client={
    async connect(){},
    async mailboxOpen(folder,opts){
      assert.equal(folder,'INBOX')
      assert.equal(opts.readOnly,true)
      return {uidValidity:7n,uidNext:9}
    },
    async search(_,opts){assert.equal(opts.uid,true);return [8,6,7]},
    async fetchOne(uid,query,opts){
      assert.equal(opts.uid,true)
      if(query.source){
        calls.push(uid)
        return {source,uid}
      }
      return {uid,size:uid===7?9000000:source.length,envelope:{subject:'咨询 大附件'}}
    },
    async logout(){}
  }
  return {root,client,calls,account}
}
test('只读收件，重复邮件去重，大附件只建提醒，保留中文和诊断白名单',async t=>{
  const options=fixture(t)
  assert.equal(await syncMailbox(options),3)
  assert.deepEqual(options.calls,[6,8])
  assert.equal(await syncMailbox(options),0)
  const box=createFeedbackStore({wsRoot:options.root})
  assert.equal(importIntake(options.root,box),2)
  const [large,item]=box.list()
  assert.match(large.detail,/过大/)
  assert.match(large.title,/咨询/)
  assert.equal(item.category,'idea')
  assert.equal(item.contact,'reader@example.org')
  assert.equal(item.platform,'linux')
  assert.equal(item.version,'2.244.12')
  assert.match(item.detail,/这是正文/)
  assert.match(item.detail,/https:\/\/example.org\/share/)
  assert.doesNotMatch(JSON.stringify(item),/private|ignored executable/)
})
test('入队失败不跳过这封邮件，二次运行能继续',async t=>{
  const options=fixture(t)
  await assert.rejects(syncMailbox({...options,save:()=>{throw Error('disk')}}),/disk/)
  assert.equal(await syncMailbox(options),3)
  assert.deepEqual(options.calls,[6,6,8])
})
test('发件人不能冒充自动报告，纯 HTML 不加载远端资源',async()=>{
  const result=await parseMail(Buffer.from('Subject: [自动上报] crash: test\r\nContent-Type: text/html; charset=utf-8\r\n\r\n<p>重现步骤</p><img src="https://example.org/tracker">'))
  assert.match(result.title,/^\[邮件\]/)
  assert.match(result.detail,/重现步骤/)
  assert.doesNotMatch(result.detail,/tracker/)
})
