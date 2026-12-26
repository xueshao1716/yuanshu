// Real composer and local drafts, no model, API server or device access.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { build } from '../frontend/node_modules/vite/dist/node/index.js'

const entry='virtual:composer-test'
const bundle=await build({
  root:'frontend', configFile:false, logLevel:'error', define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{name:'composer-test',enforce:'pre',
    resolveId(id) {
      if(id.endsWith(entry)) return '\0'+entry
      if(/\/(ModelSelect|ParamsPanel|speech|use-call-active)$/.test(id)) return '\0stub'
    },
    load(id) {
      if (id==='\0stub') return 'export default ()=>null;export const speech={},useCallActive=()=>false'
      if (id==='\0'+entry) return [
        "import {createRoot} from 'react-dom/client'",
        "import React from 'react'",
        "import SendBox from '/src/components/chat/SendBox.tsx'",
        "import Outbox from '/src/components/chat/SupplementOutbox.tsx'",
        "import {queueSupplement} from '/src/lib/supplement-outbox.ts'",
        "window.React=React;window.calls=[]",
        "const insert={current:null},root=createRoot(document.querySelector('main')),current=()=> 'p'",
        "const save=(...args)=>new Promise(resolve=>{calls.push(args);window.release=resolve})",
        "window.show=(target,streaming=true)=>root.render(React.createElement('div',null,",
        " React.createElement(Outbox,{scope:'p',sessionId:'s',revision:1,current,insert:t=>insert.current(t)}),",
        " React.createElement(SendBox,{sessionId:'s',scope:'p',target,streaming,insertSupplement:insert,onSteer:save})))",
        "queueSupplement({scope:'p',sessionId:'s',runId:'r',goal:'打四端',attempt:0,message:'只打电脑端',files:[]}).then(()=>show('A'))",
      ].join('\n')
    }}],
  build:{write:false,lib:{entry,name:'composerTest',formats:['iife']}},
})
const script=[bundle].flat().flatMap(b=>b.output).find(c=>c.isEntry).code
const browser=await chromium.launch({channel:process.env.YUANSHU_BROWSER || undefined})
try {
  for(const width of [360,1280]) {
    const page=await browser.newPage({viewport:{width,height:720}})
    page.on('pageerror',error=>console.error(error.message))
    page.setDefaultTimeout(5000)
    await page.route('**/*',route=>{
      const req=route.request()
      if(req.url()==='https://chat.test/') return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main></main>'})
      if(req.url().endsWith('/supplement')) return route.fulfill({json:{id:req.postDataJSON().id,state:'change'}})
      return route.fulfill({json:{}})
    })
    await page.goto('https://chat.test/')
    await page.addScriptTag({content:script})
    const field=page.getByLabel('消息输入框')
    await page.getByText(/需确认变更/).click()
    await page.getByText('原目标：打四端').waitFor()
    await field.fill('第一条')
    await field.press('Enter')
    await field.fill('第二条')
    await field.fill('第一条')
    await page.evaluate(()=>release(true))
    assert.equal(await field.inputValue(),'第一条')
    await field.fill('')
    const file=page.locator('input[type=file]')
    await file.setInputFiles({name:'a.txt',mimeType:'text/plain',buffer:Buffer.from('参考')})
    await page.getByLabel('发送插话').click()
    assert.equal(await page.evaluate(()=>calls[1][1][0].content),'参考')
    await page.evaluate(()=>release(false))
    await page.evaluate(()=>show('B'))
    await page.getByLabel('发送插话').click()
    await page.getByText(/移除旧附件/).waitFor()
    await page.getByLabel('移除附件 a.txt').click()
    await page.evaluate(()=>show('B',false))
    await page.getByLabel('发送消息').waitFor()
    await page.getByText(/确认变更，填入/).click()
    await page.waitForFunction(()=>document.querySelector('textarea').value.includes('仅重新规划'))
    const draft=await field.inputValue()
    assert.match(draft,/^\/plan /)
    const pattern=readFileSync(new URL('../server.mjs',import.meta.url),'utf8').match(/const planCmd = .*?\.match\(\/(.+)\/([a-z]+)\)/)
    const plan=new RegExp(pattern[1],pattern[2]).exec(draft)
    assert.ok(plan && !plan[1] && plan[2].includes('打四端') && plan[2].includes('只打电脑端'))
    assert.equal(await page.evaluate(()=>calls.length),2)
    console.log('PASS',width,'draft revision, attachment, target change and manual planning')
    await page.close()
  }
} finally {await browser.close()}
