// Real component + mocked network and OS notification boundary. Never contacts a running server.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from '../frontend/node_modules/vite/dist/node/index.js'
const entry='virtual:dynamic-test'
const bundle=await build({
  root:'frontend',configFile:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{name:'dynamic-test',enforce:'pre',
    resolveId(id){
      if(id.endsWith(entry)) return '\0'+entry
      if(id==='../store') return '\0sessions'
    },
    load(id){
      if(id==='\0sessions') return 'export const useApp=()=>({sessions:[]})'
      if(id==='\0'+entry) return [
        "import React from 'react'",
        "import {createRoot} from 'react-dom/client'",
        "import Center from '/src/components/DynamicCenter.tsx'",
        "import {notifyTaskDone} from '/src/lib/notify.ts'",
        "window.React=React; window.notices=[]",
        "window.Notification=class {static permission='granted'; constructor(){notices.push(this)} close(){}}",
        "window.push=(workspace,id)=>notifyTaskDone('模拟提醒','内容',id,{workspace,id})",
        "createRoot(document.querySelector('main')).render(React.createElement(Center,{mobile:innerWidth<700,studio:false,analyze:s=>window.draft=s}))"
      ].join('\n')
    }}],
  build:{write:false,lib:{entry,name:'testDynamics',formats:['iife']}}
})
const files=[bundle].flat().flatMap(b=>b.output)
const browser=await chromium.launch({channel:process.env.YUANSHU_BROWSER||'msedge'})
try {
  for(const width of [360,1280]) {
    const page=await browser.newPage({viewport:{width,height:720}})
    page.setDefaultTimeout(4000)
    page.on('pageerror',e=>console.error(e.message))
    const workspace='a'.repeat(24)
    const rows=Array.from({length:18},(_,i)=>({id:String(i).padStart(36,'0'),title:'资讯整理'+i+' · '+'下载连续超时'.repeat(12),
      ts:Date.now()-i*60000,source:'task',status:'失败',body:'本次执行 '+i,read:false,pending:true}))
    let offline=false
    let rejectWrite=false
    const writes=[]
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url()),q=url.searchParams
      if(url.href==='https://dynamic.test/') return route.fulfill({contentType:'text/html',body:'<!doctype html><main></main>'})
      if(!url.pathname.startsWith('/api/dynamics')) { writes.push('unexpected'); return route.abort() }
      if(url.pathname.endsWith('/detail')) {
        if(offline) return route.abort()
        if(q.get('workspace')!==workspace) return route.fulfill({status:409,json:{error:'工作台不匹配'}})
        return route.fulfill({json:rows.find(r=>r.id===q.get('id'))})
      }
      if(req.method()==='POST') {
        const b=req.postDataJSON()
        writes.push(b.id ?? b.through)
        if(rejectWrite) return route.abort()
        if(b.id) rows.find(r=>r.id===b.id).read=b.read
        else rows.slice(0,b.through).forEach(r=>r.read=true)
      }
      const items=rows.filter(r=>(!q.get('source')||q.get('source')===r.source)&&(q.get('unread')!=='1'||!r.read))
        .map(r=>({...r,unread:+!r.read,members:[r]}))
      return route.fulfill({json:{workspace,through:18,unread:rows.filter(r=>!r.read).length,items}})
    })
    await page.goto('https://dynamic.test/')
    await page.addStyleTag({content:'*{box-sizing:border-box}'+files.find(f=>f.fileName.endsWith('.css')).source})
    await page.addScriptTag({content:files.find(f=>f.isEntry).code})
    const click=label=>page.getByRole('button',{name:label,exact:true}).click()
    await click('动态')
    await page.getByLabel('来源').selectOption('watchdog')
    await page.getByText('暂无符合条件的动态').waitFor()
    await page.getByLabel('来源').selectOption('task')
    await click('未读')
    const list=page.locator('.dynamic-list')
    await list.locator('strong').nth(11).scrollIntoViewIfNeeded()
    const pos=await list.evaluate(el=>el.scrollTop)
    assert.ok(pos>0)
    await list.locator('strong').nth(11).click()
    await page.locator('article h2').waitFor()
    await click('返回动态')
    assert.equal(await page.getByLabel('来源').inputValue(),'task')
    assert.equal(await page.getByRole('button',{name:'未读',exact:true}).getAttribute('aria-pressed'),'true')
    assert.ok(await list.evaluate(el=>el.scrollTop)>0)
    await click('关闭动态')
    await page.evaluate(async args=>{for(const id of args.ids) await window.push(args.workspace,id)}, {workspace,ids:rows.slice(0,2).map(r=>r.id)})
    offline=true
    await page.evaluate(()=>notices[1].onclick())
    await page.getByRole('alert').waitFor()
    assert.deepEqual(writes,[rows[11].id])
    offline=false
    await click('重试')
    await page.locator('article h2').filter({hasText:'资讯整理1 ·'}).waitFor()
    await page.evaluate(()=>notices[0].onclick())
    await page.locator('article h2').filter({hasText:'资讯整理0 ·'}).waitFor()
    assert.ok(await page.locator('article').evaluate(el=>el.scrollWidth<=el.clientWidth))
    rejectWrite=true
    await click('标为未读')
    await page.getByRole('alert').waitFor()
    rejectWrite=false
    await click('重试')
    await page.getByRole('button',{name:'标为已读',exact:true}).waitFor()
    assert.equal(rows[0].read,false)
    rejectWrite=true
    await click('全部已读')
    await page.getByRole('alert').waitFor()
    rejectWrite=false
    rows.push({...rows[0],id:'new-arrival'})
    await click('重试')
    await page.getByText('1 条未读',{exact:true}).waitFor()
    assert.equal(rows.at(-1).read,false)
    await click('让小语分析')
    assert.ok((await page.evaluate(()=>window.draft)).includes('本次执行 0'))
    assert.deepEqual(writes,[rows[11].id,rows[1].id,rows[0].id,rows[0].id,rows[0].id,18,18])
    offline=true
    await page.evaluate(target=>{
      window.acks=[]
      window.__TAURI__={core:{invoke:async(cmd,args)=>{
        if(cmd==='peek_dynamic') return target
        if(cmd==='ack_dynamic') window.acks.push(args.target)
      }}}
      window.dispatchEvent(new Event('yuanshu-dynamic-pending'))
    },workspace+':'+rows[2].id)
    await page.getByRole('alert').waitFor()
    assert.deepEqual(await page.evaluate(()=>window.acks),[])
    offline=false
    await click('重试')
    await page.locator('article h2').filter({hasText:'资讯整理2 ·'}).waitFor()
    assert.deepEqual(await page.evaluate(()=>window.acks),[workspace+':'+rows[2].id])
    console.log(width,'筛选、列表返回、长中文、倒序点击、离线重试、仅草稿通过')
    await page.close()
  }
} finally { await browser.close() }
