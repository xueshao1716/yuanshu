import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

// Windows PowerShell 5.1 must resolve its own Security module even when npm
// was launched from PowerShell 7, whose module path is incompatible.
const windowsEnv = Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PSModulePath$/i.test(key)))

test('Windows recovery relaunches a stopped watcher without a duplicate while active',
  {skip: process.platform !== 'win32'}, async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'feedback restart '))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true,maxRetries:10,retryDelay:200}))
  const config = path.join(root,'config')
  const launcher = path.join(root,'windows.ps1')
  const marker = path.join(root,'started.txt')
  const pidFile = path.join(root,'feedback','watch.pid')
  fs.mkdirSync(config)
  fs.copyFileSync(path.join(import.meta.dirname,'windows.ps1'),launcher)
  fs.writeFileSync(path.join(root,'sync.mjs'),[
    "import fs from 'node:fs'",
    "if (!process.argv.includes('--watch') || process.env.YUANSHU_FEEDBACK_MAIL_USER !== 'test@example.invalid') process.exit(1)",
    "fs.appendFileSync('started.txt',process.pid+'\\n')",
    "setTimeout(()=>{},3000)"
  ].join('\n'))
  const ps = (...args)=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive',...args],{
    encoding:'utf8',windowsHide:true,timeout:15000,
    env:{...windowsEnv,TEST_MAIL_FIXTURE:path.join(config,'mail.xml')}
  })
  ps('-Command',"[pscredential]::new('test@example.invalid',(ConvertTo-SecureString 'fixture' -AsPlainText -Force)) | Export-Clixml -LiteralPath $env:TEST_MAIL_FIXTURE")
  const run = action=>ps('-File',launcher,action,'-Workspace',root,'-ConfigDir',config)
  const starts = ()=>fs.existsSync(marker) ? fs.readFileSync(marker,'utf8').trim().split(/\s+/).filter(Boolean) : []
  async function waitFor(check,message) {
    const end = Date.now()+15000
    while (!check() && Date.now()<end) await delay(100)
    assert.ok(check(),message)
  }
  assert.match(run('enable'),/enabled/i)
  for (const count of [1,2]) {
    assert.match(run('recover'),/requested feedback recovery/i)
    await waitFor(()=>starts().length===count && fs.existsSync(pidFile),'watcher did not start')
    assert.equal(fs.readFileSync(pidFile,'utf8').trim(),starts().at(-1))
    assert.match(run('recover'),/already running/i)
    await waitFor(()=>!fs.existsSync(pidFile),'watcher did not stop')
  }
  assert.equal(starts().length,2)
})

test('Windows recovery requires opt-in, skips a running watcher and reports stale sync',
  {skip: process.platform !== 'win32'}, t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'feedback recovery '))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const config = path.join(root,'config')
  const run = action => execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',
    path.join(import.meta.dirname,'windows.ps1'),action,'-Workspace',root,'-ConfigDir',config],
    {encoding:'utf8',windowsHide:true,timeout:15000,env:windowsEnv})
  fs.mkdirSync(config)
  fs.mkdirSync(path.join(root,'feedback'))
  fs.writeFileSync(path.join(root,'feedback','sync-status.json'),JSON.stringify({mail:{ok:true,count:0,at:1}}))
  assert.match(run('status'),/stale=True/i)
  assert.match(run('recover'),/disabled/i)
  assert.match(run('enable'),/enabled/i)
  assert.match(run('recover'),/not configured/i)
  fs.writeFileSync(path.join(config,'mail.xml'),'invalid test fixture')
  fs.writeFileSync(path.join(root,'feedback','watch.pid'),String(process.pid))
  assert.match(run('recover'),/already running/i)
  assert.match(run('disable'),/disabled/i)
  assert.match(run('recover'),/disabled/i)
})
