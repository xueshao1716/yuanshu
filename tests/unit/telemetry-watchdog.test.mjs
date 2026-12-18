import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { collectIncidents } from '../../engine/telemetry.mjs'

const now = new Date(2026,11,10,14,0).getTime()
test('服务启动时先确定程序目录，再读版本和上报构建号',()=>{
  const src=fs.readFileSync(new URL('../../server.mjs',import.meta.url),'utf8')
  const root=src.indexOf('const __dirname =')
  const version=src.indexOf('let shellVersion =')
  const stamp=src.indexOf('feedbackBuild(__dirname, shellVersion)')
  assert.ok(root >= 0 && root < version && version < stamp, '程序目录必须在读取版本和构建号之前初始化')
})
test('服务采集只读取日志尾部并转交实际重启判定',()=>{
  const src=fs.readFileSync(new URL('../../server.mjs',import.meta.url),'utf8')
  const sweep=src.slice(src.indexOf('async function telemetrySweep'),src.indexOf('void telemetrySweep()'))
  assert.ok(sweep.includes('readLogTail(WATCHDOG_LOG'))
  assert.ok(sweep.includes('readLogTail(path.join(__dirname, "crash.log")'))
  assert.ok(sweep.includes('collectIncidents({ crashTail, watchdogTail,'))
})
const recent = watchdogTail => collectIncidents({ now, watchdogTail }).incidents
const pair = (minute,code,pid) => [
  '[2026/12/10 13:'+minute+':00] server 退出 code='+code+' signal=null',
  '[2026/12/10 13:'+minute+':03] 已启动 server (pid '+pid+')，累计重启 81 次',
].join('\r\n')

test('看门狗连续四次探测失败、端口退避、计划更新均不算崩溃重启',()=>{
  const checks=[1,2,3,4].map(n=>'[2026/12/10 13:39:4'+n+'] ⚠️ 检测到 server 掉线（连续第 '+n+' 次），拉起')
  assert.deepEqual(recent([...checks,pair(41,0,1),pair(42,78,2),pair(43,1,3),pair(44,1,4)].join('\n')),[])
})
test('近半小时实际异常退出并拉起三次，即使没有探测失败仍上报',()=>{
  const lines=[pair(31,1,41),pair(38,4294967295,42),pair(45,1,43).replaceAll('2026/12/10','2026-12-10')]
  const events=recent(lines.join('\n'))
  assert.equal(events.length,1)
  assert.equal(events[0].kind,'restart')
  assert.match(events[0].summary,/3-9/)
})
test('旧记录、未来记录、未拉起、重复启动日志不增加次数，信号终止后拉起有效',()=>{
  const valid=[pair(40,1,1),pair(41,1,2)]
  const noise=[pair(29,1,3),pair(42,1,4).replaceAll('13:42','14:42'),pair(43,1,5).split('\r\n')[1],pair(44,1,6).split('\r\n')[0]]
  assert.deepEqual(recent([...valid,...noise].join('\n')),[])
  const killed=pair(46,1,7).replace('code=1 signal=null','code=null signal=SIGKILL')
  assert.equal(recent([...valid,killed].join('\n')).length,1)
})

