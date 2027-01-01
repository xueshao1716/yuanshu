import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { initUnifiedChat, handleUnifiedChat, flushCloseoutQueue } from "../../engine/unified-chat.mjs";
import { initDshKeys } from "../../engine/dsh-keys.mjs";
import { initModelRouter } from "../../engine/model/router.mjs";
import { initContextLoader } from "../../engine/context-loader.mjs";
import { initYuanshuWorkmem } from "../../engine/yuanshu-workmem.mjs";
import { init as initEmotion } from "../../engine/emotion.mjs";
import { seedMediaMode } from "../../engine/media/mode.mjs";

const image = { type: "image", model: "fixture/agnes", url: "/api/ws/file?path=agnes.png",
  verification: { status: "matched", requestedSize: "1024x1536", actualSize: "832x1248", ratioExact: true, exactSize: false } };
const generate = (modelId, index) => ({
  index, id: "call-" + modelId, type: "function", function: { name: "generate_image",
    arguments: JSON.stringify({ provider: "fixture", modelId, prompt: "雨天", wait_for_result: true }) },
});
const outcome = (_, args) => args.modelId === "agnes" ? { text: "已出图", media: image }
  : { text: "上游 400 unsupported size https://example.invalid/?sign=PRIVATE", isError: true };

async function turn(t, message, rounds, execute = outcome, context = {}, direct = false, planPending = false) {
  const requests = [], saved = [], events = [];
  const server = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const delta = rounds[requests.length] ?? { content: "全部成功了。" };
    requests.push(JSON.parse(body));
    if (delta.httpError) {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "PRIVATE 文字通道错误" } }));
      return;
    }
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end("data: " + JSON.stringify({ choices: [{ delta }] }) + "\n\ndata: [DONE]\n\n");
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ys-images-"));
  if (direct) seedMediaMode(root, true);
  const model = { provider: "fixture", id: "chat-fixture", api: "openai-completions", baseUrl: "http://127.0.0.1:" + server.address().port };
  const readJsonFile = file => file === "auth" ? { fixture: { key: "test" } } : { fixture: { models: [model] } };
  const auth = { authPath: "auth", modelsPath: "models", readJsonFile };
  const routing = { getModelList: () => [model], getDefaultModel: () => model };
  initDshKeys(auth);
  initModelRouter(routing);
  initContextLoader({ cwd: root });
  initYuanshuWorkmem(root);
  initEmotion(root);
  initUnifiedChat({ ...auth, ...routing, cwd: root, wsRoot: root, sessionDir: root, getAgentDir: () => root,
    UNIFIED_TOOLS: ["generate_image", "list_channels"].map(name => ({
      type: "function", function: { name, description: name, parameters: { type: "object", properties: {} } },
    })), executeUnifiedTool: execute });
  const entry = { planPending, sm: { appendMessage: m => saved.push(m), getTree: () => [], getSessionName: () => "draw" } };
  const writer = { push: (type, data) => events.push({ type, data }) };
  const sid = path.basename(root);
  try { await handleUnifiedChat(null, entry, message, sid, {}, undefined, writer, false, sid, model, null, context); }
  finally { await flushCloseoutQueue(); }
  const ofType = type => events.filter(e => e.type === type).map(e => e.data);
  const live = ofType("response_replace").at(-1)?.text ?? ofType("delta").map(d => d.text).join("");
  const stored = saved.filter(m => m.role === "assistant").at(-1)?.content.map(b => b.text).join("\n") || "";
  return { requests, ofType, live, stored, saved, tools: saved.filter(m => m.role === "toolResult") };
}

test("没有派发：只查通道不能直播或保存后台已提交的承诺", async t => {
  const lie = "系统那边已经并行发出去，出完就直接在这条对话里显示。";
  const { requests, live, stored, saved, ofType } = await turn(t, "用不同模型给我画个你", [
    { content: lie, tool_calls: [{ index: 0, id: "list", type: "function", function: { name: "list_channels", arguments: "{}" } }] },
    { content: lie },
  ], () => ({ text: "fixture" }));
  const prompt = requests[0].messages.at(-1).content;
  assert.doesNotMatch(prompt, /正在并行走出图/);
  assert.match(prompt, /没有.*后台代画/);
  assert.match(prompt, /wait_for_result/);
  assert.ok(!JSON.stringify(ofType("delta")).includes(lie));
  assert.ok(!JSON.stringify(saved).includes(lie));
  assert.match(live, /没有.*回执/);
  assert.equal(stored, live);
  assert.equal(ofType("done").length, 1);
});

test("追问触发 4+3 路：只交付有图的一路，直播、历史、工具状态一致", async t => {
  const models = ["agnes", "b2", "c3", "d4", "e5", "f6", "g7"];
  const { requests, ofType, live, stored, tools } = await turn(t, "图多久能发过来", [
    { tool_calls: models.slice(0, 4).map(generate) }, { tool_calls: models.slice(4).map(generate) },
    { content: "全部成功了。" },
  ]);
  assert.equal(ofType("tool_end").length, 7);
  assert.equal(ofType("interrupted").length, 0);
  assert.equal(ofType("done").length, 1);
  assert.deepEqual(ofType("media").map(m => m.toolCallId), ["call-agnes"]);
  assert.equal(tools.length, 7);
  assert.equal(tools.filter(m => m.isError).length, 6);
  assert.equal(requests.length, 3);
  assert.ok(!requests.flatMap(r => r.messages).some(m => "isError" in m));
  assert.match(live, /已交付 1 张.*6 次失败/);
  for (const name of models) assert.ok(live.includes("fixture/" + name), live);
  assert.match(live, /832x1248/);
  assert.ok(stored.includes(live));
  assert.equal(stored.split(image.url).length, 2);
  assert.doesNotMatch(stored, /全部成功|PRIVATE|不要把单次结果/);
});

test("多模型不共用单批队列，失联或未落盘不能报交付", async t => {
  const queues = [];
  const { live, stored, ofType } = await turn(t, "请用多个图形模型画一张猫", [
    { tool_calls: ["b2", "c3"].map(generate) }, { content: "全部成功了。" },
  ], (_, args, ctx) => {
    queues.push(typeof ctx.enqueueImage);
    return args.modelId === "b2" ? { text: "超时", uncertain: true, isError: true } : { text: "已生成" };
  }, { enqueueImage: () => assert.fail("多模型不共用单批队列") });
  assert.deepEqual(queues, ["undefined", "undefined"]);
  assert.equal(ofType("media").length, 0);
  assert.match(live, /已交付 0 张/);
  assert.match(live, /b2.*待核实/);
  assert.match(live, /c3.*未交付/);
  assert.equal(stored, live);
});

test("单模型保留队列：只报受理，不能报已交付或自动重发", async t => {
  const call = generate("agnes", 0);
  call.function.arguments = JSON.stringify({ modelId: "agnes", prompt: "雨天" });
  let count = 0;
  const { live, requests, stored } = await turn(t, "画一张猫", [{ tool_calls: [call] }],
    async (_, args, ctx) => ({ imageBatchId: await ctx.enqueueImage(args), text: "后台已受理" }),
    { enqueueImage: () => { count++; return "one"; } });
  assert.equal(count, 1);
  assert.equal(requests.length, 1);
  assert.match(live, /已受理.*后台/);
  assert.doesNotMatch(live, /已交付/);
  assert.equal(stored, live);
});

test("缺少工具回执不妨碍询问用户想画什么", async t => {
  const text = "你希望我画哪种风格？";
  const { live, stored } = await turn(t, "用不同模型画一张", [{ content: text }]);
  assert.equal(live, text);
  assert.equal(stored, text);
});

test("即使开启旁路，点名 Banana 和 GPT Image 也走各自独立的绘图工具", async t => {
  const { requests, live } = await turn(t, "用 Banana Pro 2K 和 GPT Image 各画一张猫", [
    { tool_calls: ["banana-pro-2k", "gpt-image-1"].map(generate) },
  ], outcome, {}, true);
  assert.match(requests[0].messages.at(-1).content, /wait_for_result/);
  assert.match(live, /已交付 0 张，2 次失败/);
  assert.match(live, /banana-pro-2k.*失败/);
  assert.match(live, /gpt-image-1.*失败/);
  assert.doesNotMatch(live, /PRIVATE/);
});

test("同一请求反复失败仍中断，保住同批成功图片、全部回执和真实暂停原因", async t => {
  const retry = i => ({ ...generate("b2", i % 4), id: "fail-" + i });
  const { ofType, live, stored, tools, requests } = await turn(t, "请用多个模型画一张猫", [
    { tool_calls: [0, 1, 2, 3].map(retry) }, { tool_calls: [retry(4), retry(5), generate("agnes", 2)] },
  ]);
  assert.equal(requests.length, 2);
  assert.deepEqual(ofType("interrupted").map(m => m.reason), ["tool_loop_stuck"]);
  assert.equal(ofType("done").length, 0);
  assert.equal(tools.length, 7);
  assert.equal(ofType("media").length, 1);
  assert.match(live, /已交付 1 张，6 次失败/);
  assert.ok(stored.includes(live) && stored.includes(image.url));
});

test("只有一路回执时说明缺口，不臆断另一个点名模型也已派发", async t => {
  const { live, stored, requests } = await turn(t, "用 Banana Pro 2K 和 GPT Image 各画一张猫", [
    { tool_calls: [generate("banana-pro-2k", 0)] }, { content: "两个模型都已经发出去了。" },
  ]);
  assert.equal(requests.length, 2);
  assert.match(live, /GPT Image.*未收到.*回执/);
  assert.match(live, /banana-pro-2k.*失败/);
  assert.equal(stored, live);
});

test("多个模型给网页配图，不能吞掉网页交付说明", async t => {
  const { live, stored } = await turn(t, "做个网页，用不同模型配图", [
    { tool_calls: ["agnes", "b2"].map(generate) }, { content: "网页已完成，入口是 index.html。" },
  ]);
  assert.match(live, /网页已完成/);
  assert.match(live, /已交付 1 张/);
  assert.ok(stored.includes(live));
});

test("仅描述需求未声称开画，不能把否定答复改写成出图回执", async t => {
  const text = "我还没有提交绘制，你想要怎样的背景？";
  const { live } = await turn(t, "用不同模型给我画个你", [{ content: text }]);
  assert.equal(live, text);
});

test("多模型口语画猫：单路出图不代表其余模型也派发了", async t => {
  const { requests, live, stored } = await turn(t, "用不同模型画猫", [
    { tool_calls: [generate("agnes", 0)] }, { content: "都已提交了。" },
  ]);
  assert.match(requests[0].messages.at(-1).content, /wait_for_result/);
  assert.match(live, /已交付 1 张/);
  assert.match(live, /其他模型.*回执/);
  assert.ok(stored.includes(live));
});

test("长提示点名各画猫：不重复播思考，不把没回执的承诺当完成", async t => {
  const { requests, live, ofType } = await turn(t, "用 Banana Pro 2K 和 GPT Image 各画猫。" + "背景是深蓝色的夜空。".repeat(8), [
    { reasoning_content: "看一下模型。", content: "都已经发出去了。" },
  ]);
  assert.match(requests[0].messages.at(-1).content, /wait_for_result/);
  assert.match(live, /没有.*回执/);
  assert.equal(ofType("think").map(d => d.text).join(""), "看一下模型。");
});

test("多模型讨论和否定指令不派发绘图，保留原答复", async t => {
  for (const message of ["用不同模型分析动画风格", "用不同模型讨论，不要画猫"]) {
    const { requests, live } = await turn(t, message, [{ content: "分析已经生成。" }]);
    assert.doesNotMatch(requests[0].messages.at(-1).content, /wait_for_result/);
    assert.equal(live, "分析已经生成。");
  }
});

test("澄清阶段即使开启旁路也不注入绘图指令或下发工具", async t => {
  const { requests, live, ofType } = await turn(t, "用不同模型画图", [
    { content: "你想画什么？" },
  ], outcome, { creativeClarification: true }, true);
  assert.doesNotMatch(requests[0].messages.at(-1).content, /wait_for_result|后台代画/);
  assert.equal(requests[0].tools?.length ?? 0, 0);
  assert.equal(ofType("media").length, 0);
  assert.equal(live, "你想画什么？");
});

test("规划途中暂停也能正常收尾，不误发完成和绘图", async t => {
  const steering = { consume: () => ({ pause: "规划已暂停。" }) };
  const { requests, ofType, stored } = await turn(t, "用不同模型画图", [], outcome, { steering }, true, true);
  assert.equal(requests.length, 0);
  assert.equal(ofType("interrupted")[0].reason, "supplement_change");
  assert.equal(ofType("done").length, 0);
  assert.match(stored, /规划已暂停/);
});

test("出图后文字通道失败：保留图片和逐路回执，不重发、不报整轮成功", async t => {
  const { requests, ofType, live, stored } = await turn(t, "用不同模型画图", [
    { tool_calls: ["agnes", "b2"].map(generate) }, { httpError: true },
  ]);
  assert.equal(requests.length, 2);
  assert.equal(ofType("done").length, 0);
  assert.equal(ofType("interrupted")[0].reason, "model_request_failed");
  assert.match(live, /已交付 1 张，1 次失败/);
  assert.match(stored, /agnes\.png/);
  assert.ok(stored.includes(live));
  assert.doesNotMatch(stored + JSON.stringify(ofType("interrupted")), /PRIVATE/);
});
