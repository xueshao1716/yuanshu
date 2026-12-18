import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {syncOnce,settings} from './sync.mjs'
import {pullCloud} from './cloud.mjs'
test('未提供运营端配置时不联网，配置不完整时明确报错',async()=>{
  assert.deepEqual(await syncOnce(settings({})),{})
  assert.throws(()=>settings({YUANSHU_FEEDBACK_MAIL_USER:'bugs@qq.com'}))
  assert.throws(()=>settings({YUANSHU_FEEDBACK_CLOUD_URL:'https://example.org'}))
  await assert.rejects(pullCloud({base:'http://example.org',token:'x'.repeat(40)}),/设置/)
})
test('云端失败不阻断邮箱。状态中只留数量和时间',async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-sync-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const options=settings({YUANSHU_CWD:root,YUANSHU_FEEDBACK_MAIL_USER:'bugs@163.com',
    YUANSHU_FEEDBACK_MAIL_PASS:'secret',YUANSHU_FEEDBACK_CLOUD_URL:'https://example.org',
    YUANSHU_FEEDBACK_SYNC_TOKEN:'x'.repeat(40)})
  assert.equal(options.account.host,'imap.163.com')
  const status=await syncOnce(options,{cloud:async()=>{throw Error('secret')},mail:async()=>2})
  assert.equal(status.cloud.ok,false)
  assert.equal(status.mail.count,2)
  assert.ok(status.mail.at)
  const state=fs.readFileSync(path.join(root,'feedback','sync-status.json'),'utf8')
  assert.doesNotMatch(state,/secret|bugs@|example.org|xxxxxxxx/)
  assert.deepEqual(JSON.parse(state),status)
})
