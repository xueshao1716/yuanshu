// 主动推送话术：人设名 / 说清什么事 / 排版校验（2026-10-30）
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { composeNotice, checkNotice, personaName, noticeEnvelope, FALLBACK } from "../../engine/notice-voice.mjs";
import { formatWechatPush } from "../../engine/wechat/push-format.mjs";

const ws = () => fs.mkdtempSync(path.join(os.tmpdir(), "voice-"));

test('冷会话只统计窗口内有成功结果的任务、失败交付和仍有效的待办', async () => {
  const { coldWakeFacts } = await import('../../engine/notice-voice.mjs');
  assert.equal(typeof coldWakeFacts, 'function');
  const now = Date.now();
  const task = (label,status,startedAt=now-5000) => ({label,lastRun:new Date(now).toISOString(),history:[{status,startedAt,durationMs:300}]});
  const result = coldWakeFacts({now,hours:6,tasks:[
    task('日报','ok'),task('已停止','stopped'),task('失败','error'),task('昨天','ok',now-86400000),
    {...task('运行中','ok'),running:true}, {label:'刚开始',lastStart:new Date(now).toISOString()}],
    ledger:[{at:now-500,verdict:'RED',runId:'f1',summary:'缺少验证'}, {at:now+100,verdict:'RED',runId:'f2'}],
    pending:[{state:'pending',text:'确认排期',expiresAt:now+1000},{state:'pending',text:'已过期',expiresAt:now-1},{state:'approved',text:'已批'}]});
  assert.deepEqual(result.done,['日报']);
  assert.equal(result.blocked.length,1);
  assert.match(result.blocked[0],/f1.*缺少验证/);
  assert.deepEqual(result.askTitles,['确认排期']);
  assert.equal(result.asks,1);
  assert.equal(coldWakeFacts({now,hours:6}),null);
});

test("人设名从人格定义读；读不到回退小语", () => {
  const root = ws();
  assert.equal(personaName(root), "小语");
  fs.mkdirSync(path.join(root, "记忆"), { recursive: true });
  fs.writeFileSync(path.join(root, "记忆", "人格定义.json"), JSON.stringify({ name: "阿语" }), "utf8");
  assert.equal(personaName(root), "阿语");
});

test("校验：禁用「元枢」「详情在元枢」", () => {
  assert.equal(checkNotice("元枢 · 下午，回来看看").ok, false);
  assert.equal(checkNotice("有 3 件事等你，回来看看").ok, false);
  assert.equal(checkNotice("今天做完了海报", { kind: "done" }).ok, true);
  assert.equal(checkNotice("详情在元枢").ok, false);
});

test("校验：太长 / 空 / 看不出发生了什么都算不合格", () => {
  assert.equal(checkNotice("").ok, false);
  assert.equal(checkNotice("嗯".repeat(120)).ok, false);
  const r = checkNotice("在吗");
  assert.equal(r.ok, false);
  assert.match(r.reasons.join(" "), /没看出发生了什么/);
});

test("她自己写的合格话术会被采用", async () => {
  const out = await composeNotice({
    kind: "done", facts: { what: "海报", minutes: 49 }, wsRoot: ws(),
    write: async () => "海报做完了，用了 49 分钟。",
  });
  assert.equal(out.source, "model");
  assert.match(out.text, /49 分钟/);
});

test("第一次写了禁用词 → 重写一次", async () => {
  let n = 0;
  const out = await composeNotice({
    kind: "done", facts: { what: "海报", minutes: 60 }, wsRoot: ws(),
    write: async () => {
      n += 1;
      return n === 1 ? "元枢 · 下午，做完海报了" : "海报做完了，用了 60 分钟。";
    },
  });
  assert.equal(n, 2);
  assert.equal(out.source, "model-retry");
  assert.ok(!out.text.includes("元枢"));
});

test("两次都不合格 → 用兜底话术（绝不发空白）", async () => {
  const out = await composeNotice({ kind: "done", facts: { what: "海报", minutes: 120 }, wsRoot: ws(), write: async () => "元枢 详情在元枢" });
  assert.equal(out.source, "fallback");
  assert.match(out.text, /120 分钟/);
  assert.ok(!out.text.includes("元枢"));
});

test("没有写作通道也能给兜底", async () => {
  const out = await composeNotice({ kind: "night", facts: { learned: 3 } });
  assert.equal(out.source, "fallback");
  assert.match(out.text, /3 条/);
});

test("信封：抬眼是时间、摘要说清什么事", () => {
  const env = noticeEnvelope({ kind: "morning", facts: { pending: 4, first: "改海报" }, now: new Date("2026-10-30T08:10:00").getTime(), text: "早" });
  assert.match(env.head, /早上 08:10/);
  assert.match(env.summary, /4 件待办/);
  assert.match(env.summary, /改海报/);
});

test("微信排版：抬头带人设名，结尾是「什么事」不是「详情在元枢」", () => {
  const text = formatWechatPush({
    title: "下午 16:42", body: "你走了 49 分钟，海报还留着", kind: "companion",
    sender: "小语", summary: "你离开 49 分钟，活还留着", now: new Date("2026-10-30T16:42:00"),
  });
  assert.match(text, /小语/);
  assert.match(text, /16:42 · 你离开 49 分钟/);
  assert.ok(!text.includes("详情在元枢"));
  assert.ok(!text.includes("元枢 ·"));
});

test('反思类：没有数据时不许说「发现了什么问题」（编造守卫）', () => {
  const bad = checkNotice('刚复盘发现一处关键遗漏，已沉淀修正方案', { kind: 'reflection', facts: {} });
  assert.equal(bad.ok, false);
  assert.match(bad.reasons.join(' '), /没有轨迹却说有发现/);
  const ok = checkNotice('回放 42 条轨迹，经验库记录 2 条。', { kind: 'reflection', facts: { events: 42, learned: 2 } });
  assert.equal(ok.ok, true);
});

test('反思类的兜底话术说清回放了多少条', async () => {
  const out = await composeNotice({ kind: 'reflection', facts: { events: 42, winner: 'v3' }, wsRoot: ws() });
  assert.equal(out.source, 'fallback');
  assert.match(out.text, /42/);
});

test('交付门 RED：done 类不许说完成，直接给没过门的兜底', async () => {
  const gate = { verdict: 'RED', summary: '1 个改动文件没被验证覆盖' };
  const out = await composeNotice({ kind: 'done', facts: { what: '海报', minutes: 3, gate }, wsRoot: ws() });
  assert.equal(out.source, 'fallback');
  assert.match(out.text, /交付门没过/);
  assert.match(out.text, /没被验证覆盖/);
  assert.ok(!/做完了.*看一眼/.test(out.text), 'RED 时不能是那句轻松的完成话术');
});

test('交付门 GREEN：正常说完成', async () => {
  const out = await composeNotice({ kind: 'done', facts: { what: '海报', minutes: 3, gate: { verdict: 'GREEN' } }, wsRoot: ws() });
  assert.match(out.text, /做完了/);
  assert.ok(!/交付门/.test(out.text));
});

test('离开推送：报完成/卡住/待拍板的具体事实', () => {
  const t = FALLBACK.away({ away: '6 小时', done: ['晨报', '资产整理'], blocked: ['一次交付RED'], asks: 2 });
  assert.match(t, /做完 2 件/);
  assert.match(t, /晨报/);
  assert.match(t, /1 件卡住/);
  assert.match(t, /2 件等你拍板/);
  assert.ok(!/回来接着做/.test(t), '不许再问回来接着做');
});

test('离开推送：没有事实就明说，不编数字', () => {
  const t = FALLBACK.away({ away: '2 小时' });
  assert.match(t, /2 小时/);
  assert.doesNotMatch(t, /没新动静|没事/);
  assert.ok(!/做完/.test(t));
  assert.ok(!/等你拍板/.test(t));
});

test('离开提醒：缺记录、空台账和非空台账都不能凭空添加数量或名称', async () => {
  const bad = '人走6小时。任务3项已结，卡在B模块审批。有1处需你定夺，随时说。👌';
  for (const facts of [{away:'6 小时'}, {away:'6 小时',done:[],blocked:[],asks:0},
    {away:'6 小时',done:['晨报'],blocked:['图片导出'],asks:2}]) {
    for (const text of [bad, '任务3项已结，卡在B模块。', '今天卡在B模块', '2件已办完，1件结清。', '那版海报还留着，6小时了']) {
      assert.equal(checkNotice(text, {facts}).ok, false, text);
    }
    const out = await composeNotice({kind:'away',facts,write:async()=>bad});
    assert.doesNotMatch(out.text, /B模块|3项|定夺/);
    assert.equal(checkNotice(out.text, {facts}).ok, true);
  }
});

test('有卡点不代表要拍板，有审批不代表卡住', () => {
  const a = FALLBACK.away({away:'6 小时',blocked:['导出失败']});
  assert.match(a, /导出失败/);
  assert.doesNotMatch(a, /拍板|审批/);
  const b = FALLBACK.away({away:'6 小时',asks:1,askTitles:['确认排期']});
  assert.match(b, /确认排期.*事务台/);
  assert.doesNotMatch(b, /卡住/);
});

test('简报和待拍板只陈述来源事实，未知待办不能显示为零', async () => {
  for (const [kind, facts, expected] of [
    ['morning',{pending:1,first:'校对'},/1 件.*校对/],
    ['morning',{},/未能读取/],
    ['morning',{pending:null,askTitles:['确认排期']},/确认排期.*事务台/],
    ['night',{events:2,learned:1},/2 个会话.*1 条/],
    ['reflection',{report:1,learned:1},/复盘.*1 条/],
    ['ask',{what:'选择纸张'},/选择纸张.*事务台/],
  ]) {
    const out = await composeNotice({kind,facts,write:async()=> '今天有7件事，卡在B模块。'});
    assert.match(out.text, expected);
    assert.doesNotMatch(out.text, /B模块|7件/);
    assert.doesNotMatch(noticeEnvelope({kind,facts,text:out.text}).summary, /0 件待办|回放 0 条/);
  }
});

test('晨报：空清单、读取失败、有效审批分别处理', async () => {
  const { morningFacts } = await import('../../engine/notice-voice.mjs');
  assert.equal(typeof morningFacts,'function');
  assert.equal(morningFacts([]).pending,0);
  assert.equal(morningFacts(undefined).pending,null);
  assert.equal(morningFacts([null]).pending,null);
  const result = morningFacts([{text:'校对',done:false},{text:'归档',done:true}],
    [{state:'pending',text:'排期',expiresAt:100},{state:'pending',text:'失效',expiresAt:1}],10);
  assert.equal(result.first,'校对');
  assert.equal(result.pending,1);
  assert.deepEqual(result.askTitles,['排期']);
  assert.match(FALLBACK.morning(result),/校对.*排期.*事务台/);
});
