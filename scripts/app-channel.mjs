// 本机安卓正式更新源，与源码推送、平台发行版和工作台部署相互独立。默认只预演。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { createHash, randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { latestApk, compareVersions } from '../engine/app-release.mjs'
import { fingerprint } from '../engine/client-evidence.mjs'
import { assertAcceptance, checkRelease } from './release-integrity.mjs'

const root = path.resolve(import.meta.dirname, '..')
const apkName = version => '元枢-v' + version + '-arm64.apk'

function channel({ port, token, instance }, { version, notify }) {
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !token || !instance) throw Error('本机连接配置不完整')
  const get = (route, auth = true) => fetch('http://127.0.0.1:' + port + route, {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(30000),
    headers: auth ? { Authorization: 'Bearer ' + token } : {},
  })
  let boot
  async function checkHost() {
    const res = await get('/api/health', false)
    const status = await res.json()
    if (!res.ok || !status.ok || status.instance !== instance || !status.boot || status.version !== version ||
        (boot && boot !== status.boot)) throw Error('工作台实例或版本不符，停止发布')
    boot = status.boot
  }
  async function read() {
    await checkHost()
    const res = await get('/api/app/latest')
    const data = await res.json()
    if (!res.ok || !data.ok || data.workbenchVersion !== version ||
        (data.android !== null && !/^\d+\.\d+\.\d+$/.test(data.android?.version))) throw Error('正式更新源状态异常')
    if (data.notify !== notify) throw Error('工作台提醒阈值与发布基线不符')
    return data.android
  }
  async function verify(size, sha256, previous) {
    const apk = await read()
    if (apk?.version !== version || apk.name !== apkName(version) || apk.size !== size || apk.url !== '/api/app/apk')
      throw Error('手机实际发现的安装包不符')
    const download = v => get('/api/app/apk?version=' + encodeURIComponent(v))
    const res = await download(version)
    if (res.status !== 200 || res.headers.get('content-type') !== 'application/vnd.android.package-archive' ||
        Number(res.headers.get('content-length')) !== size) {
      await res.body?.cancel()
      throw Error('手机安装包下载失败或长度不符')
    }
    const hash = createHash('sha256')
    let bytes = 0
    for await (const chunk of res.body) { hash.update(chunk); bytes += chunk.length }
    if (bytes !== size || hash.digest('hex') !== sha256) throw Error('手机下载内容摘要不符')
    if (previous) {
      const stale = await download(previous)
      await stale.body?.cancel()
      if (stale.status !== 409) throw Error('旧版本下载未被拒绝')
    }
    await checkHost()
  }
  return { read, verify }
}

function requireUpgrade(current, version) {
  if (current && compareVersions(current.version, version) >= 0) throw Error('禁止同版覆盖或降级')
}

function contains(parent, child) {
  const rel = path.relative(parent, child)
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel)
}

export async function promoteApk({ dir, candidate, release, receipt, endpoint, verifySignature, apply = false }) {
  const { version, commit } = release
  if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[a-f0-9]{40}$/.test(commit)) throw Error('发布基线不完整')
  if (release.notify !== '' && !/^\d+\.\d+\.\d+$/.test(release.notify)) throw Error('发布基线提醒阈值无效')
  const source = path.dirname(candidate)
  if (!fs.lstatSync(dir).isDirectory() || path.relative(dir, fs.realpathSync(dir)) ||
      contains(dir, source) || contains(source, dir)) throw Error('正式目录必须独立且非链接')
  const api = channel(endpoint, release)
  const sha256 = await fingerprint(candidate)
  const size = fs.statSync(candidate).size
  assertAcceptance(receipt, { version, commit, sha256 })
  requireUpgrade(latestApk(dir), version)
  const previous = await api.read()
  requireUpgrade(previous, version)
  if (!apply) {
    await verifySignature(candidate, version)
    return { published: false, version, sha256, size }
  }

  const dest = path.join(dir, apkName(version))
  const temp = path.join(dir, '.' + randomUUID() + '.part')
  const lock = path.join(dir, '.yuanshu-apk-publish.lock')
  const fd = fs.openSync(lock, 'wx')
  try {
    fs.copyFileSync(candidate, temp, fs.constants.COPYFILE_EXCL)
    try {
      await verifySignature(temp, version)
      requireUpgrade(await api.read(), version)
      if (await fingerprint(temp) !== sha256) throw Error('验签期间安装包摘要变化')
      requireUpgrade(latestApk(dir), version)
      const staged = fs.lstatSync(temp, { bigint: true })
      fs.linkSync(temp, dest) // 同卷原子出现，不覆盖同名文件；候选原件始终独立。
      try {
        await api.verify(size, sha256, previous?.version)
      } catch (error) {
        const current = fs.lstatSync(dest, { bigint: true, throwIfNoEntry: false })
        if (current && current.dev === staged.dev && current.ino === staged.ino) fs.unlinkSync(dest)
        throw error
      }
      return { published: true, version, sha256, size }
    } finally { fs.unlinkSync(temp) }
  } finally { fs.closeSync(fd); fs.unlinkSync(lock) }
}

function verifySignature(file, version) {
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const out = execFileSync(ps, ['-NoProfile', '-NonInteractive', '-File', path.join(root, 'scripts/verify-android-apk.ps1'),
    '-Apk', file, '-Version', version], { encoding: 'utf8', timeout: 90000, windowsHide: true })
  if (!out.includes('APK ' + version + ' capability check passed (unsigned=False)')) throw Error('缺少签名核验结果')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values: args } = parseArgs({ options: { candidate: { type: 'string' }, dir: { type: 'string' },
    runtime: { type: 'string' }, port: { type: 'string', default: '8787' }, apply: { type: 'boolean' } } })
  if (![args.candidate, args.dir, args.runtime].every(p => p && path.isAbsolute(p)))
    throw Error('请指定绝对路径 --candidate 候选APK --dir 正式目录 --runtime 运行区；正式分发另加 --apply')
  const release = checkRelease(root)
  release.notify = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).notify ?? ''
  const runtime = fs.realpathSync(args.runtime)
  const endpoint = { port: Number(args.port), token: fs.readFileSync(path.join(runtime, '.token'), 'utf8').trim(),
    instance: createHash('sha256').update(runtime.toLowerCase()).digest('hex').slice(0, 12) }
  let receipt
  try { receipt = JSON.parse(fs.readFileSync(args.candidate + '.acceptance.json', 'utf8')) }
  catch { throw Error('缺少真机验收回执或回执格式不正确') }
  console.log(await promoteApk({ ...args, endpoint, release, receipt, verifySignature }))
}
