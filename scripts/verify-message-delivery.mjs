// Offline browser smoke test. All HTTP traffic is intercepted; no real account or service.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build } from '../frontend/node_modules/vite/dist/node/index.js'

const entry = 'virtual:delivery-test'
const bundle = await build({
  root: 'frontend', configFile: false, logLevel: 'error',
  plugins: [{
    name: 'delivery-test',
    resolveId(id) { if (id.endsWith(entry)) return '\0' + entry },
    load(id) {
      if (id === '\0' + entry) return [
        "export * from '/src/lib/message-outbox.ts'",
        "export * from '/src/lib/message-storage.ts'",
        "export * from '/src/lib/supplement-outbox.ts'",
        "export { RunsApi, setApiBase, setToken } from '/src/api.ts'",
      ].join('\n')
    },
  }],
  build: { write: false, lib: { entry, name: 'delivery', formats: ['iife'] } },
})
const script = [bundle].flat().flatMap(b => b.output).find(chunk => chunk.type === 'chunk' && chunk.isEntry).code
const browser = await chromium.launch({ channel: process.env.YUANSHU_BROWSER || undefined })
try {
  const context = await browser.newContext()
  const calls = []
  await context.route('**/*', async route => {
    const req = route.request()
    if (req.url() === 'https://chat.test/') return route.fulfill({ contentType:'text/html', body:'<title>delivery</title>' })
    const url = new URL(req.url())
    if (req.method() !== 'POST' || !url.pathname.includes('/api/runs')) return route.abort()
    calls.push({ url: url.pathname, host:url.host, body:req.postDataJSON() })
    if (url.pathname.endsWith('/supplement')) {
      const {id, sequence} = req.postDataJSON()
      if (sequence === 1) return route.abort()
      return route.fulfill({json:{id,state:'received'}})
    }
    if (url.pathname.endsWith('/supplement/receipt')) {
      const {id} = req.postDataJSON()
      return route.fulfill({json:{id,state:'applied'}})
    }
    if (calls.length < 3) return route.abort()
    return route.fulfill({ json:{runId:'r',sessionId:'s',status:'completed',lastSeq:0} })
  })
  const page = await context.newPage()
  await page.goto('https://chat.test/')
  const prepare = async () => {
    await page.addScriptTag({content:script})
    await page.evaluate(() => {
      delivery.setToken('test-only')
      delivery.setApiBase('https://chat.test')
      window.YuanshuPush = { directBase: () => 'https://chat.test/direct', directFailed() { delete window.YuanshuPush } }
    })
  }
  await prepare()
  const state = await page.evaluate(async () => {
    const { messageStorage: db, newMessage, deliver, RunsApi } = delivery
    const item = newMessage('profile',{ sessionId:'s', message:'打包', files:[{path:'v',content:'原件'}], continuity:true })
    await db.add(item)
    const send = () => deliver(item,db,()=>'profile',RunsApi.create,RunsApi.receipt)
    await Promise.all([send(), send()])
    return (await db.list('profile','s'))[0].state
  })
  assert.equal(state,'pending')
  assert.deepEqual(calls.map(c=>c.url),['/direct/api/runs','/api/runs/receipt'])
  await page.reload()
  await prepare()
  const recovered = await page.evaluate(async () => {
    const { messageStorage: db, deliver, RunsApi } = delivery
    const [item] = await db.list('profile','s')
    const hidden = [...await db.list('other','s'), ...await db.list('profile','other')]
    const result = await deliver(item,db,()=>'profile',RunsApi.create,RunsApi.receipt)
    if (result.receipt) await db.transition(item,null)
    return [result.receipt?.runId, hidden.length, (await db.list('profile','s')).length]
  })
  assert.deepEqual(recovered,['r',0,0])
  assert.deepEqual(calls.map(c=>c.url),['/direct/api/runs','/api/runs/receipt','/direct/api/runs/receipt'])
  for (const call of calls) assert.deepEqual(call.body,calls[0].body)
  assert.equal(calls[0].body.files[0].content,'原件')
  assert.equal(calls[0].body.stream,true)
  console.log('PASS: IndexedDB concurrent send, direct failure, reload, scoped receipt, original attachment, cleanup')
  const start = calls.length
  await page.evaluate(async origin => {
    const {queueSupplement, drainSupplements, RunsApi} = delivery
    for (const message of ['一','二','三']) await queueSupplement({
      scope:'profile', sessionId:'s', origin, attempt:0, message, files:[{path:'a.txt',content:message}],
    })
    await drainSupplements('profile','s',()=>'other', RunsApi)
  },calls[0].body)
  assert.equal(calls.length,start)
  const drain = tab => tab.evaluate(async () => {
    await delivery.drainSupplements('profile','s',()=>'profile',delivery.RunsApi)
    return (await delivery.listSupplements('profile','s')).map(r=>r.state)
  })
  assert.deepEqual(await drain(page),['pending','queued','queued'])
  assert.deepEqual(calls.slice(start).map(c=>c.url),['/direct/api/runs/receipt','/direct/api/runs/supplement'])
  assert.deepEqual(calls[start].body,calls[0].body)
  await page.reload()
  await prepare()
  const other = await context.newPage()
  await other.goto('https://chat.test/')
  await other.addScriptTag({content:script})
  await Promise.all([drain(page),drain(other)])
  assert.deepEqual(await drain(page),['applied','applied','applied'])
  const deliveries = calls.slice(start).filter(c=>c.url.endsWith('/supplement')).map(c=>c.body)
  assert.deepEqual(deliveries.map(c=>[c.sequence,c.runId,c.message,c.files[0].content]),[[1,'r','一','一'],[2,'r','二','二'],[3,'r','三','三']])
  assert.equal(new Set(deliveries.map(c=>c.id)).size,3)
  console.log('PASS: supplements bound by creation receipt, ordered across reload and tabs, no automatic resend')
} finally { await browser.close() }
