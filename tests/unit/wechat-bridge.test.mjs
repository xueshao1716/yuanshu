import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeMessage, splitForWechat, stripMarkdownForWechat, updatesOk, createIlinkClient } from "../../engine/wechat/ilink.mjs";
import { createWechatBridge, createLoopbackChat, maskId, readChatStream, readRunStream } from "../../engine/wechat/bridge.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "wx-"));
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 2000) => { const end = Date.now() + ms; while (!fn()) { if (Date.now() > end) throw new Error("timeout"); await tick(); } };

test("normalizeMessage：私聊文本、群消息、自己发的", () => {
  const dm = normalizeMessage({ from_user_id: "u1@im.wechat", context_token: "c", item_list: [{ type: 1, text_item: { text: " 你好 " } }, { type: 2 }] }, "bot@im.bot");
  assert.deepEqual([dm.sender, dm.text, dm.isGroup, dm.itemTypes, dm.contextToken], ["u1@im.wechat", "你好", false, "1,2", "c"]);
  assert.equal(normalizeMessage({ from_user_id: "g@chatroom", item_list: [] }).isGroup, true);
  assert.equal(normalizeMessage({ from_user_id: "bot@im.bot" }, "bot@im.bot"), null);
  assert.equal(normalizeMessage({}), null);
});

test("splitForWechat：超长按段落切，每段不超过上限", () => {
  const para = "一二三四五六七八九十。".repeat(30);
  const parts = splitForWechat(`${para}\n\n${para}\n\n${para}`, 400);
  assert.ok(parts.length >= 3);
  assert.ok(parts.every((p) => p.length <= 400 && p.length > 0));
  assert.equal(parts.join("").replace(/\s/g, ""), `${para}${para}${para}`);
  assert.deepEqual(splitForWechat("短句"), ["短句"]);
  assert.deepEqual(splitForWechat(""), []);
});

test("updatesOk 以 msgs 数组为准", () => {
  assert.equal(updatesOk({ msgs: [] }), true);
  assert.equal(updatesOk({ ret: 0 }), true);
  assert.equal(updatesOk({ ret: -14 }), false);
});

test("ilink 客户端带上协议头和 base_info", async () => {
  const calls = [];
  const fake = async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify({ ret: 0 })); };
  const c = createIlinkClient({ fetch: fake, base: "https://x" });
  await c.sendText("tok", "u1", "hi", "ctx");
  const body = JSON.parse(calls[0].init.body);
  assert.equal(calls[0].url, "https://x/ilink/bot/sendmessage");
  assert.equal(calls[0].init.headers.Authorization, "Bearer tok");
  assert.equal(calls[0].init.headers["iLink-App-Id"], "bot");
  assert.equal(body.base_info.channel_version, "2.2.0");
  assert.equal(body.msg.context_token, "ctx");
  assert.equal(body.msg.item_list[0].text_item.text, "hi");
});

test("maskId 不暴露完整微信号", () => {
  assert.equal(maskId("o9cq80wXRB4rZOPZ4BMbRWqK-pas@im.wechat"), "o9cq…pas@im.wechat");
  assert.equal(maskId(""), "");
});

test("readChatStream 只收正文，error 事件抛出", async () => {
  const sse = (s) => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(s)); c.close(); } }));
  assert.equal(await readChatStream(sse('event: tool\ndata: {"name":"bash"}\n\nevent: delta\ndata: {"text":"你"}\n\nevent: delta\ndata: {"text":"好"}\n\n')), "你好");
  await assert.rejects(readChatStream(sse('event: error\ndata: {"message":"坏了"}\n\n')), /坏了/);
});

function fakeWorld() {
  const sent = [];
  let inbox = [];
  const client = {
    fetchQr: async () => ({ value: "q1", url: "https://liteapp/q1" }),
    qrStatus: async () => ({ status: "confirmed", bot_token: "T", ilink_bot_id: "bot@im.bot", ilink_user_id: "owner@im.wechat" }),
    getUpdates: async (_t, cursor) => { await tick(2); const msgs = inbox; inbox = []; return { msgs, get_updates_buf: `b${(+String(cursor.buf).slice(1) || 0) + 1}` }; },
    sendText: async (_t, to, text, ctx) => { sent.push({ to, text, ctx }); return { ret: 0 }; },
  };
  const asked = [];
  const chat = {
    n: 0,
    createSession: async () => `s${++chat.n}`,
    ask: async (text, sid, opts = {}) => { asked.push([text, sid, !!opts.owner]); return `回：${text}`; },
  };
  return { client, chat, sent, asked, push: (m) => inbox.push(m) };
}
const dm = (from, text, ctx = "c") => ({ from_user_id: from, context_token: ctx, item_list: [{ type: 1, text_item: { text } }] });

test("扫码登录 → 自动开始收发；status 不含凭证", async () => {
  const dir = tmp(), w = fakeWorld();
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick() });
  b.startLogin();
  await until(() => b.status().running);
  w.push(dm("u1@im.wechat", "在吗"));
  w.push(dm("g@chatroom", "群里"));
  await until(() => w.sent.length === 1);
  assert.equal(w.sent[0].to, "u1@im.wechat"); assert.equal(w.sent[0].ctx, "c"); assert.ok(w.sent[0].text.endsWith("在吗"), "回复以对方消息文本结尾（mock 原样回显 prompt，末尾即正文）");
  const st = b.status();
  assert.equal(st.loggedIn, true);
  assert.equal(st.enabled, true);
  assert.equal(st.login.state, "confirmed");
  assert.equal(st.friends, 1);
  assert.ok(!JSON.stringify(st).includes('"T"'));
  assert.ok(!JSON.stringify(st).includes("u1@im.wechat"));
  assert.ok(fs.readFileSync(path.join(dir, "cursor.json"), "utf-8").includes("b"));
  assert.equal(fs.readFileSync(path.join(dir, ".gitignore"), "utf-8"), "*\n");
  await b.stop();
  await b._waitIdle();
  assert.equal(b.status().enabled, false);
});

test("同一好友复用会话；会话失效换新会话重试一次", async () => {
  const dir = tmp(), w = fakeWorld();
  let fail = true;
  const ask = w.chat.ask;
  w.chat.ask = async (t, sid) => { if (sid === "s1" && fail && t.includes("第二句")) { fail = false; throw Object.assign(new Error("404"), { status: 404 }); } return ask(t, sid); };
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick() });
  b.start();
  w.push(dm("u1@im.wechat", "第一句"));
  await until(() => w.sent.length === 1);
  w.push(dm("u1@im.wechat", "第二句"));
  await until(() => w.sent.length === 2);
  assert.deepEqual(w.asked.map((a) => a[1]), ["s1", "s2"]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "sessions.json"), "utf-8"))["u1@im.wechat"], "s2");
  await b.stop(); await b._waitIdle();
});

function reportBridge(t, sendText) {
  const dir=tmp(), w=fakeWorld();
  fs.writeFileSync(path.join(dir,'account.json'),JSON.stringify({token:'T',botId:'bot@im.bot',userId:'owner@im.wechat'}));
  w.client.sendText=sendText;
  const b=createWechatBridge({dir,wsRoot:dir,client:w.client,chat:w.chat,sleep:()=>tick()});
  b.setNotify(true);
  t.after(async()=>{ await b.stop(); await b._waitIdle(); fs.rmSync(dir,{recursive:true,force:true}); });
  return b;
}

test("原文提醒：路径、链接、空白按原样发一条文字，不自动附文件或图片", async t => {
  const dir = tmp(), calls = [];
  const pdf = path.join(dir, "demo.pdf"), png = path.join(dir, "demo.png");
  for (const name of [pdf, png]) fs.writeFileSync(name, "fixture");
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({token:"T",userId:"owner@im.wechat",botId:"bot@im.bot"}));
  const client = {
    sendText: async (_, to, text) => { calls.push([to,text]); return {ret:0}; },
    sendImage: async () => { calls.push("image"); return {ret:0}; },
    sendFile: async () => { calls.push("file"); return {ret:0}; },
  };
  const b = createWechatBridge({dir, wsRoot:dir, client, chat:fakeWorld().chat, sleep:()=>tick()});
  t.after(async()=>{ await b.stop(); await b._waitIdle(); fs.rmSync(dir,{recursive:true,force:true}); });
  const text = "  查看报告\r\n" + pdf + "\n" + png + "\nhttps://example.org/提醒  ";
  const send = () => b.notifyOwner(text, "", "", { verbatim:true });
  await assert.rejects(send(), /通知发到微信/);
  b.setNotify(true);
  await send();
  assert.deepEqual(calls, [["owner@im.wechat",text]]);
  client.sendText = async () => ({ret:123});
  await assert.rejects(send(), /微信发送失败/);
});

test('并发汇报各自确认，后一个分段失败不影响前一个', async t=>{
  const sent=[];
  let release;
  const gate=new Promise(resolve=>{ release=resolve; });
  const b=reportBridge(t,async (_token,_to,text)=>{
    sent.push(text);
    if(sent.length===1) await gate;
    return {ret:text.startsWith('（2/2）')?123:0};
  });
  const first=b.notifyOwner('早报');
  await until(()=>sent.length===1);
  const second=b.notifyOwner('晚'.repeat(2500));
  release();
  const results=await Promise.allSettled([first,second]);
  assert.deepEqual(results.map(r=>r.status),['fulfilled','rejected']);
  assert.match(results[1].reason.message,/ret=123/);
  assert.equal(results[1].reason.partial,true);
  assert.equal(sent.length,3);
});

test('熔断期间未发送的汇报不能记为送达',async t=>{
  let calls=0;
  const b=reportBridge(t,async()=>{calls++;return {ret:123}});
  for(let i=0;i<3;i++) await assert.rejects(b.notifyOwner('测试'),/ret=123/);
  await assert.rejects(b.notifyOwner('晚报'),/熔断/);
  assert.equal(calls,3);
});

test('晚报中途重连只重试失败段，已送达的开头不重发', async t=>{
  const parts=[];
  const b=reportBridge(t,async (_token,_to,text)=>{
    parts.push(text.slice(0,5));
    return {ret:parts.length===2?123:0,errmsg:'not login'};
  });
  await b.notifyOwner('晚'.repeat(4200));
  assert.deepEqual(parts,['（1/3）','（2/3）','（2/3）','（3/3）']);
});

test('微信长汇报含序号不超限、表情完整、末段可还原，发送失败不报成功',async()=>{
  const dir=tmp(), legacy=tmp(), w=fakeWorld();
  fs.writeFileSync(path.join(legacy,'ilink-weixin-account.json'),JSON.stringify({token:'T',botId:'bot@im.bot',userId:'owner@im.wechat'}));
  const b=createWechatBridge({dir,wsRoot:dir,client:w.client,chat:w.chat,legacyDir:legacy,sleep:()=>tick()});
  b.boot();
  b.setNotify(true);
  const report='晚'+'🌱'.repeat(2400)+'结论：明早确认。';
  await b.notifyOwner(report);
  assert.equal(w.sent.length,3);
  const parts=w.sent.map(({text},i)=>{
    const label='（'+(i+1)+'/3）\n';
    assert.ok(text.startsWith(label));
    assert.ok(text.length<=2000);
    assert.equal(Buffer.from(text).toString(),text);
    return text.slice(label.length);
  });
  assert.equal(parts.join(''),report);
  let count=0;
  w.client.sendText=async()=>({ret:++count===2?123:0});
  await assert.rejects(b.notifyOwner(report),/微信发送失败/);
});

test("首次启动接管独立桥凭证（默认不自动开），notifyOwner 带上最近的 context", async () => {
  const dir = tmp(), legacy = tmp(), w = fakeWorld();
  fs.writeFileSync(path.join(legacy, "ilink-weixin-account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  fs.writeFileSync(path.join(legacy, "ilink-bridge-state.json"), JSON.stringify({ buf: "b7", ack: "" }));
  fs.writeFileSync(path.join(legacy, "ilink-weixin-sessions.json"), JSON.stringify({ "owner@im.wechat": "old-session" }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, legacyDir: legacy, sleep: () => tick() });
  b.boot();
  assert.equal(b.status().loggedIn, true);
  assert.equal(b.status().running, false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "cursor.json"), "utf-8")).buf, "b7");
  b.start();
  w.push(dm("owner@im.wechat", "嗨", "ctx-owner"));
  await until(() => w.sent.length === 1);
  assert.equal(w.asked[0][1], "old-session");
  await assert.rejects(b.notifyOwner("x"), /通知发到微信/);
  b.setNotify(true);
  await b.notifyOwner("构建好了");
  assert.deepEqual(w.sent[1], { to: "owner@im.wechat", text: "构建好了", ctx: "ctx-owner" });

  // 2026-10-12 诚实化：sendText 被拒（如 iLink 限频 ret=-2）时 notifyOwner 必须抛错，不再假成功
  const dir2 = tmp(), legacy2 = tmp();
  fs.writeFileSync(path.join(legacy2, "ilink-weixin-account.json"), JSON.stringify({ token: "T2", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  const failing = { ...w.client, sendText: async () => ({ ret: -2, errmsg: "prepare failed" }) };
  const b2 = createWechatBridge({ dir: dir2, client: failing, chat: w.chat, legacyDir: legacy2, sleep: () => tick() });
  b2.boot();
  b2.setNotify(true);
  await assert.rejects(b2.notifyOwner("收不到").then(() => { throw new Error("不该假成功"); }), /微信发送失败.*prepare failed/);
  await b2.logout(); await b2._waitIdle();
  await b.logout(); await b._waitIdle();
  assert.equal(b.status().loggedIn, false);
  // 已接管过就不再从旧目录覆盖回来之外，旧文件保持原样
  assert.ok(fs.existsSync(path.join(legacy, "ilink-weixin-account.json")));
});

test("没登录不能开启", () => {
  const b = createWechatBridge({ dir: tmp(), client: fakeWorld().client, chat: fakeWorld().chat });
  assert.throws(() => b.start(), /扫码/);
});

test("退出登录后重启不会从独立桥复活", () => {
  const dir = tmp(), legacy = tmp(), w = fakeWorld();
  fs.writeFileSync(path.join(legacy, "ilink-weixin-account.json"), JSON.stringify({ token: "T", botId: "b" }));
  createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, legacyDir: legacy }).boot();
  fs.rmSync(path.join(dir, "account.json"));
  const again = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, legacyDir: legacy });
  again.boot();
  assert.equal(again.status().loggedIn, false);
});

test("微信回复翻译成版式（标题/表格/强调/引用），且幂等", () => {
  const md = "## 结论\n\n| 项 | 状态 |\n|---|---|\n| 构建 | **通过** |\n\n- 看 `log`\n> 引用\n[链接](https://x.y)";
  const out = stripMarkdownForWechat(md);
  assert.equal(
    out,
    "▎结论\n\n▪ 项：构建\n　状态：「通过」\n\n• 看「log」\n┃ 引用\n链接（https://x.y）"
  );
  assert.equal(stripMarkdownForWechat(out), out);
  // 表格单元格里带转义竖线 \|：不残留反斜杠、不错切列
  const out2 = stripMarkdownForWechat("| 符号 | 示例 |\n|---|---|\n| 表格线 \\| | x |");
  assert.equal(out2, "▪ 符号：表格线 |\n　示例：x");
});

test("只有扫码绑定的本人走任务链路（才有母体执行身份），陌生人不走", async () => {
  const dir = tmp(), w = fakeWorld();
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick() });
  b.start();
  w.push(dm("owner@im.wechat", "我本人"));
  await until(() => w.sent.length === 1);
  w.push(dm("u9@im.wechat", "陌生人"));
  await until(() => w.sent.length === 2);
  assert.deepEqual(w.asked.map((a) => [a[0].endsWith(a[2] ? "我本人" : "陌生人"), a[2]]), [[true, true], [true, false]]);
  await b.stop(); await b._waitIdle();
});

const sse = (events) => new Response(events.map((e, i) => `id: ${i + 1}\nevent: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(""));

test("readRunStream 只收 delta 正文；失败且无正文时抛错，404 类带 status", async () => {
  assert.equal(await readRunStream(sse([{ type: "tool", data: { name: "cultivation" } }, { type: "delta", data: { text: "你" } }, { type: "delta", data: { text: "好" } }, { type: "completed", data: {} }])), "你好");
  await assert.rejects(readRunStream(sse([{ type: "failed", data: { message: "session not found" } }])), (e) => e.status === 404);
  assert.equal(await readRunStream(sse([{ type: "delta", data: { text: "半句" } }, { type: "interrupted", data: {} }])), "半句");
});

test("回环聊天：本人走 /api/runs（不续跑），其他人仍走 /api/chat", async () => {
  const calls = [];
  const f = async (url, init = {}) => {
    calls.push([url.replace("http://h", ""), init.body ? JSON.parse(init.body) : null]);
    if (url.endsWith("/api/runs")) return new Response(JSON.stringify({ runId: "r1" }), { status: 202 });
    if (url.includes("/api/runs/r1/events")) return sse([{ type: "delta", data: { text: "好" } }, { type: "completed", data: {} }]);
    return new Response('event: delta\ndata: {"text":"旧"}\n\n');
  };
  const chat = createLoopbackChat({ base: () => "http://h", token: () => "k", fetch: f, now: () => 7 });
  assert.equal(await chat.ask("hi", "s1", { owner: true }), "好");
  assert.equal(await chat.ask("hi", "s2"), "旧");
  assert.deepEqual(calls.map((c) => c[0]), ["/api/runs", "/api/runs/r1/events?after=0", "/api/chat"]);
  assert.equal(calls[0][1].backgroundRecovery, false);
  assert.equal(calls[0][1].clientRequestId, "wechat-s1-7");
});

test("readRunStream 收到终态就断开，不等服务端关流（真机：桥会一直挂着）", async () => {
  let cancelled = false;
  const body = new ReadableStream({
    start(c) {
      const enc = new TextEncoder();
      c.enqueue(enc.encode('event: delta\ndata: {"type":"delta","data":{"text":"通了"}}\n\n'));
      c.enqueue(enc.encode('event: completed\ndata: {"type":"completed","data":{}}\n\n'));
      // 故意不 close：服务端事件流在任务结束后保持心跳
    },
    cancel() { cancelled = true; },
  });
  const r = await Promise.race([readRunStream(new Response(body)), new Promise((_, no) => setTimeout(() => no(new Error("挂住了")), 1000))]);
  assert.equal(r, "通了");
  assert.equal(cancelled, true);
});

// 2026-10-07 真机：伙伴的「那你给注册了吧」「怎么不回话了」都在服务重启时被掐断，桥和服务同进程，回复永远丢了。
// 2026-10-28 改版：重启打断的消息改为**自动续跑**（先说一声"接着做完"，再跑任务）；跑不了才请对方重发。
test("处理中被重启打断的消息：下次启动自动续跑，先说一声接着做完", async () => {
  const dir = tmp(), w = fakeWorld();
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  fs.writeFileSync(path.join(dir, "inbox.json"), JSON.stringify({ "owner@im.wechat": { text: "那你给注册了吧", contextToken: "c0", at: Date.UTC(2026, 9, 6, 18, 19) } }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick() });
  b.start();
  await until(() => w.sent.length === 1);
  assert.match(w.sent[0].text, /重启/); assert.match(w.sent[0].text, /接着/);
  await until(() => w.asked.length === 1);
  assert.match(w.asked[0][0], /那你给注册了吧/, "自动重跑被打断的消息");
  assert.equal(w.asked[0][2], true, "本人消息走 owner 链路");
  await until(() => w.sent.length === 2);
  assert.ok(w.sent[1].text.endsWith("那你给注册了吧"));
  assert.equal(w.sent[1].ctx, "c0");
  await until(() => fs.readFileSync(path.join(dir, "inbox.json"), "utf-8").trim() === "{}");
  await b.stop(); await b._waitIdle();
});

test("处理中落盘，回完清掉；处理中再来的消息排队接着回，不再丢", async () => {
  const dir = tmp(), w = fakeWorld();
  let release;
  const gate = new Promise((r) => { release = r; });
  const ask = w.chat.ask;
  let started = false;
  w.chat.ask = async (t, sid, o) => { if (t.includes("长任务")) { assert.ok(fs.readFileSync(path.join(dir, "inbox.json"), "utf-8").includes("长任务")); started = true; await gate; } return ask(t, sid, o); };
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick(), ackAfterMs: 0 });
  b.start();
  w.push(dm("u1@im.wechat", "长任务"));
  await until(() => started);
  w.push(dm("u1@im.wechat", "第二句"));
  w.push(dm("u1@im.wechat", "第三句"));
  await until(() => w.sent.length === 1);
  assert.match(w.sent[0].text, /记下了/);
  release();
  await until(() => w.sent.length === 3);
  assert.ok(w.sent[1].text.endsWith("长任务"));
  assert.ok(w.sent[2].text.endsWith("第二句\n第三句"));
  await until(() => fs.readFileSync(path.join(dir, "inbox.json"), "utf-8").trim() === "{}");
  await b.stop(); await b._waitIdle();
});

test("长任务超过时限先回一句在处理，答完再回正文", async () => {
  const dir = tmp(), w = fakeWorld();
  let release;
  const gate = new Promise((r) => { release = r; });
  const origAsk = w.chat.ask;
  const asked = [];
  // 快速回执走 quickAck，不进会话；主任务等 gate
  w.chat.quickAck = async () => "在看，做完回你。";
  w.chat.ask = async (t, sid, o) => {
    asked.push(t);
    await gate;
    return origAsk(t, sid, o);
  };
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick(), ackAfterMs: 20 });
  b.start();
  w.push(dm("u1@im.wechat", "查一下"));
  await until(() => w.sent.length === 1);
  assert.match(w.sent[0].text, /做完回你/);
  release();
  await until(() => w.sent.length === 2);
  assert.ok(w.sent[1].text.endsWith("查一下"));
  await tick(40);
  assert.equal(w.sent.length, 2, "只提醒一次");
  assert.deepEqual(asked, ["查一下"], "回执不能写进对话会话");
  await b.stop(); await b._waitIdle();
});

test("发给主链的只有对方的话，规矩不再拼进正文（服务端按 surface 注入）", async () => {
  const dir = tmp(), w = fakeWorld();
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick() });
  b.startLogin();
  await until(() => b.status().running);
  w.push(dm("u1@im.wechat", "在吗"));
  try {
    await until(() => w.asked.length === 1);
    assert.equal(w.asked[0][0], "在吗");
  } finally { await b.stop(); await b._waitIdle(); }
});

test("会话文件太大且已安静一阵 → 下一条开新会话；聊得正热时不换", async () => {
  const dir = tmp(), w = fakeWorld();
  let clock = 10 * 3600_000;
  const info = { s1: { bytes: 3e6, mtimeMs: clock - 60_000 } };
  fs.writeFileSync(path.join(dir, "account.json"), JSON.stringify({ token: "T", botId: "bot@im.bot", userId: "owner@im.wechat" }));
  const b = createWechatBridge({ dir, wsRoot: dir, client: w.client, chat: w.chat, sleep: () => tick(), now: () => clock, sessionInfo: (id) => info[id] || null });
  b.start();
  try {
    w.push(dm("u1@im.wechat", "第一句"));
    await until(() => w.sent.length === 1);
    w.push(dm("u1@im.wechat", "刚聊完又一句"));
    await until(() => w.sent.length === 2);
    clock += 5 * 3600_000;
    w.push(dm("u1@im.wechat", "隔了五小时"));
    await until(() => w.sent.length === 3);
    assert.deepEqual(w.asked.map((a) => a[1]), ["s1", "s1", "s2"]);
  } finally { await b.stop(); await b._waitIdle(); }
});
