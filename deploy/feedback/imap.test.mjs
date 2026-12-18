import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import tls from 'node:tls'
import {once} from 'node:events'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {ImapFlow} from 'imapflow'
import {syncMailbox} from './mail.mjs'
import {importIntake} from '../../engine/feedback-intake.mjs'
import {createFeedbackStore} from '../../engine/feedback.mjs'

test('TLS 本机邮箱只发 EXAMINE 和 BODY.PEEK，不标已读', {timeout:18000},async t=>{
  const openssl=process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl'
  const pem=spawnSync(openssl,['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
    '-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1','-keyout','-','-out','-'],{encoding:'utf8'})
  if(pem.error?.code==='ENOENT')return t.skip('未安装 OpenSSL')
  assert.equal(pem.status,0)
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'yuanshu-tls-'))
  const source='From: Test <test@example.org>\r\nSubject: UI bug\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n点击按钮后闪退\r\n'
  const size=Buffer.byteLength(source)
  const commands=[]
  const server=tls.createServer({cert:pem.stdout,key:pem.stdout},socket=>{
    socket.write('* OK [CAPABILITY IMAP4rev1] ready\r\n')
    const lines=createInterface({input:socket,crlfDelay:Infinity})
    lines.on('line',line=>{
      const [tag,cmd,sub]=line.split(' ')
      commands.push(cmd==='UID'?cmd+' '+sub:cmd)
      const ok=()=>socket.write(tag+' OK done\r\n')
      if(cmd==='CAPABILITY')socket.write('* CAPABILITY IMAP4rev1\r\n')
      else if(cmd==='LIST')socket.write('* LIST (\\HasNoChildren) "/" "INBOX"\r\n')
      else if(cmd==='EXAMINE'){
        socket.write('* FLAGS (\\Seen)\r\n* 1 EXISTS\r\n* OK [UIDNEXT 2] next\r\n* OK [UIDVALIDITY 7] valid\r\n')
        return socket.write(tag+' OK [READ-ONLY] done\r\n')
      }else if(cmd==='UID'&&sub==='SEARCH')socket.write('* SEARCH 1\r\n')
      else if(cmd==='UID'&&sub==='FETCH'){
        if(line.includes('BODY.PEEK[]')){
          commands.push('PEEK')
          socket.write('* 1 FETCH (UID 1 BODY[]<0> {'+size+'}\r\n'+source+')\r\n')
        }else socket.write('* 1 FETCH (UID 1 RFC822.SIZE '+size+')\r\n')
      }else if(cmd==='LOGOUT')socket.write('* BYE done\r\n')
      else if(cmd!=='LOGIN')return socket.write(tag+' BAD unsupported\r\n')
      ok()
    })
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();fs.rmSync(root,{recursive:true,force:true})})
  const account={host:'127.0.0.1',user:'test@example.org',pass:'test-only'}
  const client=new ImapFlow({host:account.host,port:server.address().port,secure:true,
    auth:{user:account.user,pass:account.pass},logger:false,disableAutoIdle:true,
    tls:{ca:pem.stdout,servername:'localhost'},socketTimeout:4000})
  client.on('error',()=>client.close())
  try{assert.equal(await syncMailbox({client,account,root}),1)}
  catch(e){assert.fail('邮件协议测试失败 '+e.name+' '+commands.join(','))}
  assert.ok(commands.includes('EXAMINE')&&commands.includes('PEEK'))
  assert.doesNotMatch(commands.join(','),/SELECT|STORE|EXPUNGE/)
  const box=createFeedbackStore({wsRoot:root})
  assert.equal(importIntake(root,box),1)
  assert.equal(box.list()[0].detail,'点击按钮后闪退')
})
