import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import * as sync from '../../engine/daily-followup.mjs';
import { collectOpenLoops } from '../../engine/proactive-manager.mjs';
import { pendingReports, collectJobs, syncReports, ackReports } from '../../engine/job-state.mjs';
import { recordWork } from '../../engine/work-ledger.mjs';

const now = +new Date(2026,11,30,21,30);
const manual = '# 旧交接 10-25\r\n手工正文 $&\r\n\r\n后补内容  \r\n';
function fixture(t) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(),'continuity-'));
  t.after(()=>fs.rmSync(wsRoot,{recursive:true,force:true}));
  const memory = path.join(wsRoot,'记忆','工作记忆.md');
  const file = name => path.join(wsRoot,'记忆','运行时',name);
  fs.mkdirSync(file('.'),{recursive:true});
  fs.writeFileSync(memory, manual);
  const set = (name,items) => fs.writeFileSync(file(name+'.json'), JSON.stringify({items}));
  const opts = {wsRoot,now,tasks:[]};
  return {wsRoot,memory,file,set,opts,read:()=>fs.readFileSync(memory,'utf8')};
}
test('按最新执行轮次汇报，不重放已确认的旧格式记录，不泄露提示词',async t=>{
  const {wsRoot,set,opts,read} = fixture(t);
  const history = [{queueId:'a',startedAt:now-3600000,durationMs:0,status:'ok'},
    {startedAt:now-10*86400000,status:'error'}];
  const jobs = () => collectJobs({now,tasks:[{id:'t',prompt:'原始指令',history}]});
  assert.equal(jobs()[0].state,'done');
  assert.equal(jobs()[0].startedAt,now-3600000);
  assert.doesNotMatch(jobs()[0].label,/原始指令/);
  set('待汇报',[{id:'task:t',at:now-3600000,acked:true},{id:'other',at:now-4000,label:'历史提示词'}]);
  assert.deepEqual(syncReports(wsRoot,jobs(),{now}),[]);
  history.unshift({queueId:'b',startedAt:now-2000,status:'error'});
  assert.deepEqual(syncReports(wsRoot,jobs(),{now}),['task:t:b']);
  assert.equal(ackReports(wsRoot,['task:t:b']).acked,1);
  assert.deepEqual(syncReports(wsRoot,jobs(),{now}),[]);
  history.push({queueId:'c',startedAt:now-1000,status:'ok'});
  assert.deepEqual(syncReports(wsRoot,jobs(),{now}),['task:t:c']);
  await sync.generateDailyFollowup(opts);
  assert.doesNotMatch(read(),/历史提示词/);
});
test('Windows 换行和损坏的任务集合不能阻断其他来源',async t=>{
  const {opts,read,memory} = fixture(t);
  await sync.generateDailyFollowup(opts);
  fs.writeFileSync(memory,read().replace(/\r?\n/g,'\r\n'));
  for (const tasks of [[null],{}]) {
    await sync.generateDailyFollowup({...opts,tasks});
    assert.equal(read().split('## 历史参考').length,2);
    assert.match(read(),/例行任务.*(?:缺失|无法核实|不可核实)/);
    assert.equal(sync.checkFollowupHealth({...opts,tasks}).alert,false);
  }
});
test('6 / 12 小时只催内部汇报，兼容两种确认，过滤旧错误提醒', t=>{
  const {wsRoot,set} = fixture(t);
  const at = now-12*3600000;
  set('待汇报',[{id:'a',ackedAt:now-1},{id:'b',acked:true},{id:'c',kind:'proactive',label:'还没人看'},{id:'d',label:'叫醒'}].map(r=>({at,updatedAt:at,...r})));
  for (const hours of [6,12]) {
    const loops = collectOpenLoops({wsRoot,now:at+hours*3600000}).filter(x=>x.kind==='report-unacked');
    assert.deepEqual(loops.map(x=>x.key),['report:d']);
    assert.match(loops[0].title,/待内部汇报/);
    assert.doesNotMatch(JSON.stringify(loops),/没人看|已读|未读/);
  }
  assert.deepEqual(pendingReports(wsRoot,{now}).map(x=>x.id),['d']);
});
test('审计缺失、损坏也保留交付及任务，备份逐字；无变化跳过，缺件补齐',async t=>{
  const {opts,memory,file,set,read} = fixture(t);
  set('投递',[{at:now-1000,ok:true,channel:'wechat',kind:'task',text:'元枢 3.18.2 已部署'}]);
  assert.equal((await sync.generateDailyFollowup(opts)).ok,true);
  assert.match(read(),/据通报.*部署/);
  assert.match(read(),/动作审计.*缺失/);
  assert.equal(fs.readFileSync(memory+'.history-v1','utf8'),manual);
  assert.ok(read().endsWith(manual));
  assert.match(read(),/历史参考/);
  const daily = path.join(opts.wsRoot,'记忆','工作日结','2026-12-30.md');
  assert.match(fs.readFileSync(daily,'utf8'),/部署/);
  assert.equal((await sync.generateDailyFollowup(opts)).skipped,true);
  fs.unlinkSync(daily);
  assert.equal((await sync.generateDailyFollowup(opts)).skipped,false);
  fs.writeFileSync(file('动作审计.jsonl'),'{bad');
  await sync.generateDailyFollowup(opts);
  assert.match(read(),/动作审计.*损坏/);
  opts.tasks.push({label:'早报',history:[{startedAt:now-1,status:'ok',delivery:{status:'sent'}}]});
  await Promise.all([sync.generateDailyFollowup(opts),sync.generateDailyFollowup(opts)]);
  assert.match(read(),/早报.*渠道已发送/);
  assert.equal(read().split(sync.AUTO_START).length,2);
  assert.ok(read().endsWith(manual));
});
test('残损标记与并发手写均拒绝覆盖，健康检查独立计时并恢复',async t=>{
  const {opts,memory,read,file} = fixture(t);
  fs.writeFileSync(file('动作审计.jsonl'),'');
  fs.appendFileSync(memory,sync.AUTO_START);
  assert.equal((await sync.maybeAutoFollowup(opts)).ok,false);
  assert.equal(read(),manual+sync.AUTO_START);
  assert.equal(sync.checkFollowupHealth(opts).alert,false);
  opts.now+=900000;
  assert.equal(sync.checkFollowupHealth(opts).alert,true);
  const since=sync.checkFollowupHealth(opts).since;
  assert.equal(sync.checkFollowupHealth({...opts,now:opts.now+1000}).since,since);
  fs.writeFileSync(memory,manual);
  const pending = sync.maybeAutoFollowup(opts);
  await Promise.resolve();
  fs.appendFileSync(memory,'新手写');
  assert.equal((await pending).ok,false);
  assert.equal(read(),manual+'新手写');
  assert.equal((await sync.maybeAutoFollowup(opts)).ok,true);
  assert.equal(sync.checkFollowupHealth(opts).alert,false);
  assert.equal(sync.checkFollowupHealth({...opts,now:now+86400000}).alert,false);
});
test('后补手写不依赖水位文件；缺失工作记忆时恢复最近手写版；损坏备份拒写',async t=>{
  const {opts,memory,read,file} = fixture(t);
  await sync.generateDailyFollowup(opts);
  fs.appendFileSync(memory,'手写补充');
  fs.unlinkSync(file('自动跟进.json'));
  assert.equal((await sync.maybeAutoFollowup(opts)).ok,true);
  fs.unlinkSync(memory);
  await sync.generateDailyFollowup(opts);
  assert.ok(read().endsWith(manual+'手写补充'));
  const before=read();
  fs.writeFileSync(memory+'.history-v1','破损');
  assert.equal((await sync.maybeAutoFollowup({...opts,force:true})).ok,false);
  assert.equal(read(),before);
});
test('失败事项在当天解决后跨日不再催；仅投递变化也触发刷新',async t=>{
  const {opts,set,read,wsRoot} = fixture(t);
  set('失败台账',[{id:'x',at:now-2500,status:'blocked',area:'旧问题'}]);
  await sync.generateDailyFollowup(opts);
  assert.match(read(),/旧问题/);
  set('投递',[{at:now-1000,ok:true,text:'元枢 3.18.2 已部署'}]);
  await sync.generateDailyFollowup(opts);
  assert.match(read(),/已部署/);
  recordWork(wsRoot,{id:'x',eventId:'close',project:'验收',stage:'恢复',result:'完成',at:now,verified:true,evidence:'测试通过'});
  await sync.generateDailyFollowup({...opts,now:now+86400000});
  assert.doesNotMatch(read(),/旧问题/);
  assert.match(read(),/上次进展（2026-12-30）/);
});
