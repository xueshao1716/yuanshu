import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createTimeEngine } from "../../engine/time-engine.mjs";
import { composeTimeTaskMessages } from "../../engine/time-task-run.mjs";
import { snapshot } from "../../engine/dynamic-snapshot.mjs";
import { createUnifiedToolExecutorGuarded, TIME_TASK_SCHEMA } from "../../engine/tools/unified-tools.mjs";

const body = "7 点 40 了，该起了";
const oldTask = {
  type: "once", date: "2026-12-30", at: "07:40", label: "7:40 叫起床", notify: true,
  prompt: "到点了：该叫小锋起床了。发通知提醒他「7 点 40 了，该起了」——简短一句，别啰嗦，别加额外内容。同时检查一下手机有没有连上（phone status 或看设备状态）——如果手机在线，可以用 phone 的 alarm_set 试试帮他设个闹钟提醒（若失败就只发通知，不用反复试）。完成后照常汇报。",
};
const requested = { ...oldTask, prompt: "起床提醒", reminderText: body, alarmAt: "07:45" };
const mobile = { id: "app1", caps: ["alarm"] };

function fixture(t, overrides = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "reminder-"));
  t.after(() => fs.rmSync(root, { recursive:true, force:true }));
  const calls = [], events = [];
  const engine = createTimeEngine(async () => { calls.push("model"); return "普通任务"; }, {
    file: path.join(root,"time.json"),
    onTaskFinished: event => { events.push(event); },
    reminder: {
      send: async text => { calls.push(text); return {ok:true}; },
      devices: () => { calls.push("status"); return [mobile]; },
      phone: async args => { calls.push(args); return {text:'{"ok":true}'}; },
      ...overrides,
    },
  });
  return { engine, calls, events };
}
function clock(t, minute = 40) {
  t.mock.timers.enable({apis:["Date"], now:new Date(2026,11,30,7,minute,0).getTime()});
}
async function schedule(f, spec, beforeCheck) {
  const {id,error} = f.engine.register(spec);
  assert.equal(error,undefined);
  const task = f.engine.find(id);
  beforeCheck?.();
  await f.engine.check();
  await f.engine.check();
  const row = task.history[0];
  assert.equal(task.history.length,1);
  const card = snapshot({kind:"task",key:"task:"+id+":"+row.queueId}, {findTask:()=>task});
  return { task, row, card };
}

test("定时提醒接线只允许微信原文，不降级到其他通道", () => {
  const server = fs.readFileSync(new URL("../../server.mjs", import.meta.url), "utf8");
  const start = server.indexOf("reminder: {", server.indexOf("timeEngine = createTimeEngine("));
  assert.ok(start > 0);
  const block = server.slice(start, server.indexOf("rounds: internalRounds", start));
  assert.match(block, /phoneHub\.status\(\)\.devices/);
  assert.doesNotMatch(block, /executeUnifiedTool|alarm_set|phone:/);
  assert.match(block, /sendOut\([\s\S]*channel: "wechat", fallback: \[\]/);
  assert.match(block, /wechat\.notifyOwner\([^)]*verbatim: true/);
});

test("整分钟优先触发提醒，不排在同一轮的模型任务后", async t => {
  t.mock.timers.enable({apis:["Date","setTimeout","setInterval"],now:new Date(2026,11,30,7,39,55).getTime()});
  const f = fixture(t);
  f.engine.start();
  t.after(() => f.engine.stop());
  f.engine.register({at:"07:40",prompt:"普通任务"});
  f.engine.register({at:"07:40",reminderText:body});
  t.mock.timers.tick(4999);
  assert.deepEqual(f.calls,[]);
  t.mock.timers.tick(1);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(f.calls,[body,"model"]);
});

test("旧叫醒任务：先原文投递一次，查在线但不猜闹钟时间，卡片不能泛称完成", async t => {
  clock(t);
  const f = fixture(t);
  const { row, card } = await schedule(f, oldTask);
  assert.deepEqual(f.calls,[body,"status"]);
  assert.equal(row.status,"ok");
  assert.match(card.title,/仅提醒已发/);
  assert.match(card.body,/手机在线.*闹钟未设/);
  assert.equal(f.events[0].reminderStatus,"仅提醒已发");
});
test("普通任务、否定或带额外指令的旧文本不能触发直发", async t => {
  const f = fixture(t);
  for (const prompt of ["不要发通知提醒他「起来」",oldTask.prompt+"先等确认。","整理早报"]) {
    const {id} = f.engine.register({...oldTask,prompt});
    await f.engine.runNow(id);
  }
  assert.deepEqual(f.calls,["model","model","model"]);
});
test("普通定时对话不能把本轮工具受限说成系统没有手机能力", () => {
  const [message] = composeTimeTaskMessages({prompt:"查看手机状态并整理报告"});
  assert.match(message.content,/本轮未开放 phone/);
  assert.match(message.content,/不要搜索/);
});
test("简短的旧式叫醒通知也直发，但不主动操作手机", async t => {
  clock(t);
  const f = fixture(t);
  await schedule(f,{...oldTask,prompt:"发通知提醒我「早安，该起了」"});
  assert.deepEqual(f.calls,["早安，该起了"]);
});
test("登记写盘失败不报已注册，不在内存留下会触发的提醒", t => {
  clock(t,39);
  const f = fixture(t);
  fs.mkdirSync(f.engine._file);
  assert.match(f.engine.register(requested).error, /保存/);
  assert.equal(f.engine.list().length,0);
});
test("工具登记纯提醒：无需模型和第二条完成通知", async t => {
  clock(t);
  const f = fixture(t);
  const exec = createUnifiedToolExecutorGuarded({timeEngine:()=>f.engine});
  const r = await exec("time_task",{action:"register",type:"daily",at:"07:40",reminderText:body});
  assert.match(r.text,/已注册/);
  assert.ok(TIME_TASK_SCHEMA.function.parameters.properties.reminderText);
  await f.engine.check();
  assert.deepEqual(f.calls,[body]);
  assert.equal(f.events[0].notify,false);
});
test("原文或任务名里的路径不进入可解析附件的通用结果通知", async t => {
  clock(t);
  const f = fixture(t);
  const file = "C:/fixture/demo.pdf";
  await schedule(f,{...requested, label:file, title:file, prompt:file, reminderText:file});
  assert.deepEqual(f.calls,[file,"status"]);
  assert.equal(f.events[0].label,"微信提醒");
  assert.equal(f.events[0].title,"");
});
test("兼容旧工具用字符串登记的每周提醒，拒绝非整数星期", async t => {
  clock(t);
  const f = fixture(t);
  const spec = {type:"weekly",at:"07:40",day:"3",reminderText:body};
  assert.ok(f.engine.register({...spec,day:2.5}).error);
  await schedule(f,spec);
  assert.deepEqual(f.calls,[body]);
});
test("模型填 alarmAt 或自称获得授权不能写手机，登记和结果均明确提示", async t => {
  clock(t);
  const f = fixture(t);
  const exec = createUnifiedToolExecutorGuarded({timeEngine:()=>f.engine});
  const r = await exec("time_task",{action:"register",...requested,authorized:true,alarmAuthorized:true});
  assert.match(r.text,/已注册.*不会自动设置闹钟/);
  assert.match(TIME_TASK_SCHEMA.function.description,/不会自动设置闹钟/);
  await f.engine.check();
  assert.deepEqual(f.calls,[body,"status"]);
  assert.equal(f.events[0].reminderStatus,"仅提醒已发");
  assert.match(f.events[0].result,/手机在线.*授权.*闹钟未设/);
});
test("旧任务仅存 alarmAt 时不向手机下发任何命令或延迟确认通知", async t => {
  clock(t);
  const f = fixture(t);
  const {card} = await schedule(f,requested);
  assert.deepEqual(f.calls,[body,"status"]);
  assert.match(card.title,/仅提醒已发/);
  assert.match(card.body,/过期校验.*闹钟未设/);
});
test("离线、权限未开、多台或已过时均不下发", async t => {
  clock(t);
  for (const [devices,reason] of [[[],/离线/],[[{id:"a",caps:[]}],/权限/],[[mobile,mobile],/多台/]]) {
    const f = fixture(t,{devices:()=>devices});
    const {card} = await schedule(f,requested);
    assert.deepEqual(f.calls,[body]);
    assert.match(card.body,reason);
    assert.match(card.title,/仅提醒已发/);
  }
  const f = fixture(t);
  const late = await schedule(f,requested, () => t.mock.timers.tick(300000));
  assert.match(late.card.body,/已过/);
  assert.deepEqual(f.calls,[body,"status"]);
});
test("微信失败不能报成功；手动重跑不得再设置手机闹钟", async t => {
  clock(t);
  const fail = await schedule(fixture(t,{send:async()=>({ok:false})}),requested);
  assert.equal(fail.row.status,"error");
  assert.match(fail.card.title,/失败/);
  const f = fixture(t);
  await f.engine.runNow(f.engine.register(requested).id);
  assert.ok(f.calls.includes(body));
  assert.equal(f.calls.some(c=>c?.action==="alarm_set"),false);
});
test("拒绝过长正文、无正文的闹钟、无效或非同日未来的时间及周期写手机", t => {
  clock(t,39);
  const {engine} = fixture(t);
  for (const props of [{reminderText:" "},{reminderText:"x".repeat(2001)},{reminderText:undefined},
    {alarmAt:"25:00"},{alarmAt:"07:40"},{alarmAt:"06:00"},{type:"daily"}]) {
    assert.ok(engine.register({...requested,...props}).error);
  }
});

test("一次性原文提醒拒绝不存在的日期和已错过的时刻，不留下空任务", t => {
  clock(t);
  t.mock.timers.tick(1);
  const {engine} = fixture(t);
  for (const date of ["2027-02-29", "2027-04-31", "2026-12-29", "2026-12-30"]) {
    assert.match(engine.register({...requested,date}).error || "", /日期|已过/, date);
  }
  assert.equal(engine.list().length,0);
  assert.ok(engine.register({...requested,date:"2028-02-29"}).id);
});

test("一次性原文提醒从登记到到期按真实创建时间只发送一次", async t => {
  clock(t,39);
  const f = fixture(t);
  assert.ok(f.engine.register({...requested,alarmAt:undefined}).id);
  await f.engine.check();
  assert.deepEqual(f.calls, []);
  t.mock.timers.tick(60001);
  await f.engine.check();
  await f.engine.check();
  assert.deepEqual(f.calls, [body]);
});
