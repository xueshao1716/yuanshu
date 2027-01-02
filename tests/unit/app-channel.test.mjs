import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { createAppReleaseRoutes, latestApk } from '../../engine/app-release.mjs'
import { promoteApk } from '../../scripts/app-channel.mjs'

const version = '3.18.8'
const name = '元枢-v3.18.8-arm64.apk'
const release = { version, notify: version, commit: 'a'.repeat(40) }
const sha256 = createHash('sha256').update('fresh').digest('hex')
const receipt = { ...release, sha256, device: '隔离测试', upgrade: true, lockScreen: true,
  reconnect: true, logout: true, revoke: true }

async function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-channel-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const dir = path.join(root, 'channel'), candidate = path.join(root, 'candidates', name)
  fs.mkdirSync(dir)
  fs.mkdirSync(path.dirname(candidate))
  fs.writeFileSync(candidate, 'fresh')
  fs.writeFileSync(path.join(dir, '元枢-v3.15.0-arm64.apk'), 'old')
  const fail = {}
  const routes = createAppReleaseRoutes(dir, () => fail.notify ?? version, version)
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/api/health') return res.end(JSON.stringify({ ok: true, version, instance: 'local', boot: 'one' }))
    if (req.headers.authorization !== 'Bearer test') return res.writeHead(401).end()
    if (fail.bytes && url.pathname === '/api/app/apk') return res.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive', 'Content-Length': 5 }).end('wrong')
    if (fail.redirect) return res.writeHead(302, { Location: '/other' }).end()
    routes.find(r => r[1] === url.pathname)[2](res, req, url)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const endpoint = { port: server.address().port, token: 'test', instance: 'local' }
  const verifySignature = file => assert.equal(fs.readFileSync(file, 'utf8'), 'fresh')
  const run = options => promoteApk({ dir, candidate, release, receipt, verifySignature, endpoint, ...options })
  return { dir, fail, endpoint, run, candidate }
}

test('默认只预演，明确发布后实际回读元数据和内容，保留旧包和候选', async t => {
  const { dir, run, candidate } = await fixture(t)
  assert.equal((await run()).published, false)
  assert.equal(latestApk(dir).version, '3.15.0')
  assert.deepEqual(await run({ apply: true }), { published: true, version, sha256, size: 5 })
  assert.equal(latestApk(dir).version, version)
  assert.equal(fs.readFileSync(candidate, 'utf8'), 'fresh')
  assert.equal(fs.readFileSync(path.join(dir, '元枢-v3.15.0-arm64.apk'), 'utf8'), 'old')
  await assert.rejects(run({ apply: true }), /同版|覆盖/)
})

test('缺回执、回执过期或签名不符，不能让正式源看到候选文件', async t => {
  const { dir, run } = await fixture(t)
  for (const bad of [null, { ...receipt, lockScreen: false }, { ...receipt, sha256: '0'.repeat(64) }])
    await assert.rejects(run({ apply: true, receipt: bad }), /真机/)
  await assert.rejects(run({ apply: true, verifySignature: () => { throw Error('签名') } }), /签名/)
  assert.equal(fs.readdirSync(dir).length, 1)
})

test('下载同长度但摘要错误立即撤下本次新包', async t => {
  const { dir, run, fail } = await fixture(t)
  fail.bytes = true
  await assert.rejects(run({ apply: true }), /摘要/)
  assert.equal(latestApk(dir).version, '3.15.0')
  assert.equal(fs.readdirSync(dir).length, 1)
})

test('拒绝错误实例与跳转，不发送到其他地址', async t => {
  const { dir, run, endpoint, fail } = await fixture(t)
  await assert.rejects(run({ apply: true, endpoint: { ...endpoint, instance: 'other' } }), /实例/)
  fail.redirect = true
  await assert.rejects(run({ apply: true }))
  assert.equal(latestApk(dir).version, '3.15.0')
})

test('不覆盖更高版本，也不在验签时被换包', async t => {
  const { dir, run } = await fixture(t)
  await assert.rejects(run({ apply: true, verifySignature: file => fs.writeFileSync(file, 'rogue') }), /变化|摘要|真机/)
  fs.writeFileSync(path.join(dir, '元枢-v3.19.0-arm64.apk'), 'higher')
  await assert.rejects(run({ apply: true }), /降级|更高/)
  assert.equal(fs.existsSync(path.join(dir, name)), false)
})

test('正式目录与候选目录必须独立，禁止父子目录互用', async t => {
  const { dir, run, candidate } = await fixture(t)
  const nested = path.join(dir, 'candidates', name)
  fs.mkdirSync(path.dirname(nested))
  fs.copyFileSync(candidate, nested)
  await assert.rejects(run({ candidate: nested }), /独立/)
  await assert.rejects(run({ dir: path.dirname(path.dirname(candidate)) }), /独立/)
  assert.equal(latestApk(dir).version, '3.15.0')
})

test('提醒阈值缺失或与发布基线不符时拒绝发布，允许按基线保留小版静默', async t => {
  const { dir, run, fail } = await fixture(t)
  fail.notify = ''
  await assert.rejects(run({ apply: true }), /提醒/)
  fail.notify = '3.15.0'
  await assert.rejects(run({ apply: true }), /提醒/)
  assert.equal(latestApk(dir).version, '3.15.0')
  assert.equal((await run({ release: { ...release, notify: fail.notify } })).published, false)
})
