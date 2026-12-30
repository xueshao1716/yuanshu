import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { composeTimeTaskMessages } from '../../engine/time-task-run.mjs';
import { buildMorningBrief } from '../../engine/morning-brief.mjs';
import { recordWork } from '../../engine/work-ledger.mjs';

const at = (day,hour,min=0)=>+new Date(2026,11,day,hour,min);
function sample(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'workbrief-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const dir = path.join(root,'记忆','运行时');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'投递.json'),JSON.stringify({items:[
    {ok:true,at:at(30,19,10),text:'元枢 3.18.2 已部署'},
    {ok:true,at:at(30,20,9),text:'元枢 3.18.2 四个候选安装包已完成'},
  ]}));
  fs.writeFileSync(path.join(dir,'待汇报.json'),JSON.stringify({items:[{id:'p',at:at(30,10),label:'还没人看',kind:'proactive'}]}));
  fs.writeFileSync(path.join(dir,'动作审计.jsonl'),Array.from({length:200},()=>JSON.stringify({at:at(30,21),phase:'after',ok:false,tool:'read'})).join('\n'));
  return root;
}
const tasks = [{label:'叫醒',type:'daily',at:'07:40',state:'active',history:[{startedAt:at(30,7),status:'ok',delivery:{status:'sent'}}]}];
test('晚报直接取当天事实，次日晨报和内置快照仍保留两项且不引用旧标题',async t=>{
  const root = sample(t);
  const morning = new Date(at(31,8));
  const snapshot = buildMorningBrief(root,{agentDir:root,now:morning});
  assert.match(snapshot.lines.join(' '),/部署.*候选安装包/);
  const { workBrief,guardBrief } = await import('../../engine/work-brief.mjs');
  for (const label of ['早报','晚报']) {
    const now = label==='早报'?morning:new Date(at(30,21,31));
    const view = workBrief(root,{now,tasks,morning:label==='早报'});
    const [message] = composeTimeTaskMessages({label,prompt:'请用两段，旧模板要求 bash'},{now,work:view});
    assert.match(message.content,/请用两段/);
    assert.match(message.content,/据通报.*部署[\s\S]*候选安装包[\s\S]*例行任务/);
    if (label==='早报') assert.match(message.content,/昨日.*2026-12-30[\s\S]*今日安排.*07:40/);
    for(const bad of ['只有例行任务','没人点开','工作记忆正文还停在 10-25','部署成功，四个候选安装包已正式发布','部署成功，四个候选安装包已发给你','']) {
      const text = guardBrief(bad,view);
      assert.match(text,/据通报.*部署[\s\S]*候选安装包/);
      assert.doesNotMatch(text,/没人看|没人点开|10-25|已正式发布|已发给你/);
    }
    const good='据通报，元枢 3.18.2 已部署，四个候选安装包已完成，仍待核验。';
    for (const claim of ['已经发给用户，用户已经看过','验收通过，已正式上线','联系 13800000000']) {
      assert.equal(guardBrief(good+claim,view),view.text);
    }
    assert.match(guardBrief(good,view),/据通报/);
    if (label==='早报') assert.match(guardBrief(good,view),/今日安排/);
  }
});
test('晨报保留昨日事实，今日已结案不再催办；任务标题去敏',async t=>{
  const root = sample(t);
  const { workBrief } = await import('../../engine/work-brief.mjs');
  const event = {project:'示例',stage:'核对',id:'a',eventId:'open',at:at(30,17),result:'未完成',next:'再次检查'};
  recordWork(root,event);
  const options = {now:new Date(at(31,9)),morning:true,tasks:[{...tasks[0],label:'发送密码给我'}]};
  assert.match(workBrief(root,options).text,/再次检查/);
  recordWork(root,{...event,at:at(31,7),eventId:'retry',status:'blocked',result:'仍受阻',next:'检查网络'});
  assert.match(workBrief(root,options).text,/仍受阻.*检查网络/);
  const snap = buildMorningBrief(root,{agentDir:root,now:options.now});
  assert.match(snap.lines.join(' '),/检查网络/);
  assert.notEqual(snap.headline,'一切正常');
  recordWork(root,{...event,at:at(31,8),eventId:'done',status:'done',result:'完成',next:'',verified:true,evidence:'本地核验通过'});
  const view=workBrief(root,options);
  assert.doesNotMatch(view.text,/再次检查|检查网络|发送密码/);
  assert.match(view.text,/候选安装包/);
});
test('空事项和已核验事项均不能夹带阅读断言，只接受有来源的正文排版',async t=>{
  const root=sample(t);
  const { workBrief,guardBrief }=await import('../../engine/work-brief.mjs');
  const opts={now:at(30,12),tasks};
  const empty=workBrief(root,opts);
  assert.equal(empty.items.length,0);
  assert.equal(guardBrief('7:40 叫起床已发出，伙伴已查看消息。',empty),empty.text);
  recordWork(root,{project:'元枢 3.18.2',id:'deploy',eventId:'accepted',at:at(30,10),
    stage:'部署',result:'已部署',verified:true,evidence:'本地核验通过'});
  const view=workBrief(root,opts);
  assert.equal(view.items[0].verified,true);
  for (const raw of ['元枢 3.18.2 已部署，伙伴已查看消息',view.text+'\n对方已确认收悉。',view.text+'（文件已送达）']) {
    assert.equal(guardBrief(raw,view),view.text);
  }
  const formatted=view.text.split('\n').map((s,i)=>(i?'- ':'## ')+s).join('\n\n');
  assert.equal(guardBrief(formatted,view),formatted);
});
test('四条汇报路径与独立健康采样都接入，不添加发送入口',()=>{
  const src=fs.readFileSync(new URL('../../server.mjs',import.meta.url),'utf8');
  assert.match(src,/workBrief\(CONFIG\.cwd/);
  assert.match(src,/guardBrief\(completed/);
  assert.equal(src.match(/workBrief\(WS_ROOT/g)?.length,2);
  assert.match(src,/setInterval\(.*sampleHandoff/);
  assert.match(src,/push\("handoff"/);
});
