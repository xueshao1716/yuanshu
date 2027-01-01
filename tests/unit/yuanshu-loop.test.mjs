// 元枢主循环：工具轮走调度器（abort/并行），run_code 进 UNIFIED_TOOLS
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, appendFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { setImmediate as tick } from "node:timers/promises";
import { ABORTED_MARKER } from "../../engine/tool-scheduler.mjs";
import { recordStuckEvent, detectStuck } from "../../engine/yuanshu-stuck.mjs";
import {
  toolCallLoopKey,
  runYuanshuToolRound,
  toolCallsFromPlan,
  attachYuanshuCodeTool,
} from "../../engine/yuanshu-loop.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function tc(name, args = {}, id = name) {
  return { id, type: "function", function: { name, arguments: JSON.stringify(args) } };
}

for (const count of [7, 8]) {
  test(`跨两批 ${count} 次绘图：先提交后完成的成功图和其余不同线路的失败都能交回模型`, async () => {
    const history = [], stuckEvents = [], ended = [];
    const calls = Array.from({ length: count }, (_, i) => tc("generate_image", {
      prompt: "海边", provider: i === 0 ? "agnes" : "studio", modelId: `m${i}`, wait_for_result: true,
    }, `draw-${i}`));
    for (const toolCalls of [calls.slice(0, 4), calls.slice(4)]) {
      const round = await runYuanshuToolRound({
        toolCalls, history, stuckEvents, policyDecide: () => ({ decision: "allow" }),
        execute: async (_, { provider }) => {
          if (provider !== "agnes") return { text: "生成失败：上游暂不可用", isError: true };
          await tick();
          return { text: "已返回图片：/generated/agnes.png", media: { type: "image", url: "/generated/agnes.png" } };
        },
        onToolEnd: id => ended.push(id),
      });
      assert.equal(round.stop, undefined);
    }
    assert.equal(ended[3], "draw-0");
    assert.deepEqual(history.map(m => m.tool_call_id), calls.map(c => c.id));
    assert.match(history[0].content, /agnes\.png/);
    assert.ok(!history[0].isError);
    for (const reply of history.slice(1)) {
      assert.equal(reply.isError, true);
      assert.doesNotMatch(reply.content, /同一工具连续失败/);
    }
  });
}

test("绘图连错按实际请求区分：模型、通道、画幅、尺寸和场景改变都是新尝试", () => {
  const base = { prompt: "海边", provider: "studio", modelId: "image" };
  const fail = args => recordStuckEvent("generate_image", args, { text: "失败", isError: true });
  const previous = Array.from({ length: 5 }, () => fail(base));
  for (const change of [{ modelId: "other" }, { provider: "other" }, { aspect_ratio: "2:3" },
    { size: "1024x1024" }, { prompt: "山谷" }, { subject: "self" }, { count: 2 }, { wait_for_result: true }]) {
    assert.equal(detectStuck([...previous, fail({ ...base, ...change })]), null, JSON.stringify(change));
  }
  const same = fail({ modelId: "image", provider: "studio", prompt: " 海边 ", count: 1, ignored: "nonce" });
  assert.equal(detectStuck([...previous, same])?.soft, false, "换字段顺序、默认值或无关字段仍是重复");
});

test("同一绘图请求六连败硬停：保留同批后续结果、原始回执和连续的工具消息", async () => {
  const history = [], stuckEvents = [], seenCalls = new Map(), receipts = new Map();
  const draw = i => tc("generate_image", { prompt: "海边", provider: "studio", modelId: "image" }, `fail-${i}`);
  let attempt = 0;
  const round = async toolCalls => {
    history.push({ role: "assistant", content: null, tool_calls: toolCalls });
    return runYuanshuToolRound({
      toolCalls, history, stuckEvents, seenCalls, policyDecide: () => ({ decision: "allow" }),
      execute: async (name, args) => {
        if (name === "read") return { text: "文件不存在", isError: true };
        if (args.modelId === "other") return { text: "成功：/generated/last.png" };
        return { text: "上游失败".repeat(32) + `回执-${++attempt}`, isError: true };
      },
      onToolEnd: (id, _, args, out) => receipts.set(id, out),
    });
  };
  const first = await round([1, 2, 3, 4].map(draw));
  assert.equal(first.stop, undefined);
  const second = await round([draw(5), draw(6), tc("generate_image", { prompt: "海边", modelId: "other" }, "ok"), tc("read")]);
  assert.match(second.stop?.error || "", /连续失败 6 次/);
  assert.equal(receipts.size, 8);
  const tools = history.filter(m => m.role === "tool");
  assert.equal(tools.length, 8);
  assert.equal(second.stop.reason, "tool_loop_stuck");
  assert.equal(second.stop.history, history);
  assert.deepEqual(second.toolPlan.map(t => t.status), ["error", "error", "completed", "error"]);
  assert.equal(stuckEvents.length, 8);
  for (const [i, entry] of history.entries()) {
    if (entry.role !== "assistant") continue;
    assert.deepEqual(history.slice(i + 1, i + 5).map(m => m.tool_call_id), entry.tool_calls.map(c => c.id));
  }
  assert.match(tools[3].content, /连续失败 4 次/);
  assert.match(tools[5].content, /回执-6/);
  assert.match(tools[6].content, /last\.png/);
  assert.equal(tools[7].isError, undefined);
  assert.doesNotMatch(receipts.get("fail-6").text, /系统提示|自查|宿主纠偏/);
});

test("toolCallLoopKey：不同 SVG 文件和内容不能合并为同一调用", () => {
  const a = toolCallLoopKey("write", { path: "a.svg", content: "<svg><rect/></svg>" });
  const b = toolCallLoopKey("write", { path: "b.svg", content: "<svg><circle/></svg>" });
  assert.notEqual(a, b);
  assert.notEqual(a, toolCallLoopKey("write", { path: "a.svg", content: "<svg><circle/></svg>" }));
});

test("含 SVG 的网页分块追加可完成收尾，保留全部工具结果和检查点", async () => {
  const dir = mkdtempSync(join(tmpdir(), "yuanshu-svg-chunks-"));
  const path = join(dir, "website.html");
  const chunks = ["<!doctype html><html><body>", ...Array.from({ length: 5 }, (_, i) =>
    `<section id="part-${i}"><svg><text>${i}</text></svg>${"x".repeat(6000)}</section>`), "</body></html>"];
  const history = [], stuckEvents = [], seenCalls = new Map();
  try {
    for (let i = 0; i < chunks.length; i++) {
      const args = { path, content: chunks[i], append: i > 0 };
      const result = await runYuanshuToolRound({
        toolCalls: [tc("write", args, `chunk-${i}`)], history, stuckEvents, seenCalls,
        sandboxWsRoot: dir,
        execute: async (_name, a) => {
          (a.append ? appendFileSync : writeFileSync)(a.path, a.content, "utf8");
          return { text: "写入成功" };
        },
        policyDecide: () => ({ decision: "allow" }), jitForPath: () => [],
      });
      assert.equal(result.stop, undefined, `第 ${i + 1} 块内容不同，应继续`);
      assert.equal(result.toolPlan[0].status, "completed");
    }
    assert.equal(readFileSync(path, "utf8"), chunks.join(""));
    assert.equal(history.length, chunks.length);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("edit 同一路径中不同 SVG 片段不得误判循环", async () => {
  const history = [], stuckEvents = [], seenCalls = new Map();
  for (let i = 0; i < 4; i++) {
    const result = await runYuanshuToolRound({
      toolCalls: [tc("edit", { path: "page.html", old_string: `part-${i}`, new_string: `<svg><text>${i}</text></svg>` })],
      history, stuckEvents, seenCalls, execute: async () => ({ text: "已修改" }),
      policyDecide: () => ({ decision: "allow" }), jitForPath: () => [],
    });
    assert.equal(result.stop, undefined);
  }
});

test("runYuanshuToolRound：已 abort 的未启动工具不执行", async () => {
  const ran = [];
  const ac = new AbortController();
  ac.abort();
  const history = [];
  const r = await runYuanshuToolRound({
    toolCalls: [tc("read", { path: "a.txt" })],
    history,
    execute: async (name) => { ran.push(name); return { text: "ok" }; },
    signal: ac.signal,
    seenCalls: new Map(),
    policyDecide: () => ({ decision: "allow" }),
    jitForPath: () => [],
  });
  assert.equal(ran.length, 0);
  assert.equal(history[0].content, ABORTED_MARKER);
  assert.ok(!r.stop);
});

test("runYuanshuToolRound：策略 deny 不调用执行器", async () => {
  const ran = [];
  const history = [];
  await runYuanshuToolRound({
    toolCalls: [tc("bash", { command: "rm -rf /" })],
    history,
    execute: async (name) => { ran.push(name); return { text: "ok" }; },
    seenCalls: new Map(),
    policyDecide: () => ({ decision: "deny", note: "危险操作" }),
    jitForPath: () => [],
  });
  assert.equal(ran.length, 0);
  assert.match(String(history[0].content), /系统拦截/);
});

test("runYuanshuToolRound：返回可恢复的 toolPlan 及完成状态", async () => {
  const history = [];
  const r = await runYuanshuToolRound({
    toolCalls: [tc("read", { path: "README.md" }, "call-1")],
    history,
    execute: async () => ({ text: "ok" }),
    seenCalls: new Map(),
    policyDecide: () => ({ decision: "allow" }),
    jitForPath: () => [],
  });
  assert.equal(r.toolPlan.length, 1);
  assert.deepEqual(r.toolPlan[0].args, { path: "README.md" });
  assert.equal(r.toolPlan[0].id, "call-1");
  assert.equal(r.toolPlan[0].name, "read");
  assert.equal(r.toolPlan[0].status, "completed");
  assert.equal(r.toolPlan[0].isError, false);
});

test("toolCallsFromPlan：恢复时只重建未完成步骤并保留参数", () => {
  assert.deepEqual(toolCallsFromPlan([
    { id: "done", name: "read", args: { path: "done.txt" }, status: "completed" },
    { id: "legacy", name: "read", status: "pending" },
    { id: "pending", name: "write", args: { path: "next.txt", content: "x" }, status: "pending" },
    { id: "uncertain", name: "bash", args: { command: "echo hi" }, status: "uncertain" },
  ]), [
    { id: "pending", type: "function", function: { name: "write", arguments: '{"path":"next.txt","content":"x"}' } },
    { id: "uncertain", type: "function", function: { name: "bash", arguments: '{"command":"echo hi"}' } },
  ]);
});

test("runYuanshuToolRound：相同成功调用 3 次给内部自查，不中断", async () => {
  const seenCalls = new Map();
  const history = [];
  const args = { path: "a.svg", content: "<svg></svg>" };
  for (let i = 0; i < 2; i++) {
    const r = await runYuanshuToolRound({
      toolCalls: [tc("write", args, `w${i}`)],
      history,
      execute: async () => ({ text: "ok" }),
      seenCalls,
      policyDecide: () => ({ decision: "allow" }),
      jitForPath: () => [],
    });
    assert.ok(!r.stop);
  }
  const third = await runYuanshuToolRound({
    toolCalls: [tc("write", args, "w3")],
    history,
    execute: async () => ({ text: "ok" }),
    seenCalls,
    policyDecide: () => ({ decision: "allow" }),
    jitForPath: () => [],
  });
  // 2026-11-13 口径：发现自己重复了要"换路继续"，不是不干了——所以这里不能有 stop。
  assert.ok(!third.stop, "重复调用不允许中断任务");
  const hints = history.filter(m => m.role === "system").map(m => String(m.content));
  assert.equal(hints.length, 1, "第 3 次塞一条内部自查");
  assert.match(hints[0], /内部自查/);
  assert.match(hints[0], /换一条路|换参数|换工具/);
  assert.match(String(history.filter(m => m.role === "tool").pop()?.content || ""), /\[自查\]/);
});

test("attachYuanshuCodeTool 把 run_code 挂进工具表", () => {
  const tools = [];
  attachYuanshuCodeTool(tools, {
    runCodeToolDef: () => ({
      name: "run_code",
      description: "编排多步",
      parameters: { type: "object", properties: { program: { type: "string" } } },
      handler: async () => ({ text: "ok" }),
    }),
  });
  assert.equal(tools[0].function.name, "run_code");
  attachYuanshuCodeTool(tools, { runCodeToolDef: () => ({ name: "run_code", handler: async () => ({ text: "x" }) }) });
  assert.equal(tools.length, 1, "不得重复挂");
});

test("unifiedChat 工具轮必须走 runYuanshuToolRound；handleUnifiedChat 启动时 initEngine", () => {
  const src = readFileSync(join(ROOT, "engine", "unified-chat.mjs"), "utf8");
  const start = src.indexOf("export async function unifiedChat");
  assert.ok(start >= 0, "找不到 unifiedChat 定义");
  // 2026-12-13：原来用固定 14000 字符窗口，函数一长就假红（实测距离 14094，差 94 字）。
  // 改成按"下一个顶层 export"切边界，行为不变但不再随代码长度误报。
  const nextExport = src.indexOf("\nexport ", start + 10);
  const fn = src.slice(start, nextExport > start ? nextExport : start + 40000);
  assert.ok(fn.includes("runYuanshuToolRound"), "主循环不能再手写串行 await execute");
  const h = src.slice(src.indexOf("export async function handleUnifiedChat"), src.indexOf("export async function handleUnifiedChat") + 2500);
  // 2026-09-09：initEngine 热身升级为 ensureEngineInit（可观察可重试，见 yuanshu-engine-hardening）
  assert.ok(h.includes("ensureEngineInit"), "元枢开口先把自己的引擎热起来（ensureEngineInit），run_code 才进主工具表");
});
