import test from 'node:test';
import assert from 'node:assert/strict';
import { createCuaCodeRuntime, CUA_RUN_CODE_SCHEMA } from '../../engine/computer-use/cua-code.mjs';

// 2026-12-25：cua_run_code —— 借鉴 DSH @deepseek-ai/dsh-cua 的持久 REPL；底层复用元枢 ComputerUseService。
function makeRuntime(overrides = {}) {
  const calls = [];
  let rt;
  rt = createCuaCodeRuntime({
    idleMs: 60_000,
    runComputer: async (action, payload, ctx) => {
      calls.push({ action, payload, ctx });
      if (overrides.runComputer) return overrides.runComputer(action, payload, ctx);
      if (action === 'status') return { ok: true, value: { supported: true, enabled: true, busy: false } };
      if (action === 'windows') return { ok: true, value: { windows: [{ id: 'w1', title: '记事本', process: 'notepad.exe' }, { id: 'w2', title: '计算器', process: 'calc.exe' }] } };
      if (action === 'observe') return {
        ok: true, value: { observationId: 'obs-1', mode: payload.mode || 'tree', window: 'w1', width: 800, height: 600 },
        imagePath: 'C:/tmp/cua-shot.png', media: { url: '/api/media/shot.png', type: 'image' },
      };
      return { ok: true, value: { ok: true, action } };
    },
  });
  return { rt, calls };
}

test('cua_run_code：同一会话持久变量、顶层 await、inspect/console 日志、截图回传、动作复用 cua.*', async () => {
  const { rt, calls } = makeRuntime();
  try {
    const r1 = await rt.run({ program: `
const wins = await cua.windows();
inspect('wins', wins.windows.length);
const obs: any = await cua.observe({ mode: 'screen', window: wins.windows[0].id });
const n = 3;
await cua.click({ observationId: obs.observationId, elementId: 'e1' });
console.log('clicked', n);
obs.width + n
` }, { sessionId: 's1' });
    assert.equal(r1.isError, false, r1.text);
    assert.match(r1.text, /── 程序输出 ──/);
    assert.match(r1.text, /wins 2/);
    assert.match(r1.text, /clicked 3/);
    assert.match(r1.text, /── 返回值 ──\n803/);
    assert.equal(r1.imagePath, 'C:/tmp/cua-shot.png');
    assert.deepEqual(r1.media, { url: '/api/media/shot.png', type: 'image' });
    assert.deepEqual(calls.map(c => c.action), ['windows', 'observe', 'click']);
    assert.equal(calls[0].ctx.sessionId, 's1');
    assert.equal(calls[1].payload.mode, 'screen');
    assert.equal(calls[1].payload.window, 'w1');
    assert.equal(calls[2].payload.observationId, 'obs-1');

    const r2 = await rt.run({ program: 'n * 2 + obs.width' }, { sessionId: 's1' });
    assert.equal(r2.isError, false, r2.text);
    assert.match(r2.text, /806/);
    assert.equal(calls.length, 3, '第二段程序不再重复调用 cua 动作');

    // 不同会话不共享变量
    const r3 = await rt.run({ program: 'typeof n' }, { sessionId: 's2' });
    assert.equal(r3.isError, false, r3.text);
    assert.match(r3.text, /"undefined"|undefined/);
  } finally { rt.disposeAll(); }
});

test('cua_run_code：错误会作为失败返回；环境在错误后仍可继续使用', async () => {
  const { rt } = makeRuntime({ runComputer: async (action) => action === 'click' ? { ok: false, text: '未授权：已拒绝操作电脑' } : { ok: true, value: {} } });
  try {
    const bad = await rt.run({ program: "await cua.click({ observationId: 'obs-1', elementId: 'e1' })" }, { sessionId: 'err' });
    assert.equal(bad.isError, true);
    assert.match(bad.text, /未授权/);
    const ok = await rt.run({ program: '1 + 1' }, { sessionId: 'err' });
    assert.equal(ok.isError, false, ok.text);
    assert.match(ok.text, /2/);
  } finally { rt.disposeAll(); }
});

test('cua_run_code：超时终止 worker，下次调用自动重建；同一会话串行排队', async () => {
  let observed = 0;
  const { rt } = makeRuntime({ runComputer: async (action) => {
    if (action === 'observe') { observed++; return new Promise(res => setTimeout(() => res({ ok: true, value: { observationId: 'o' } }), 500)); }
    return { ok: true, value: { windows: [] } };
  } });
  try {
    const slow = await rt.run({ program: 'await cua.observe({ mode: "screen" })', timeoutMs: 120 }, { sessionId: 'slow' });
    assert.equal(slow.isError, true);
    assert.match(slow.text, /超过/);
    const again = await rt.run({ program: 'const k = 2; await new Promise(r => setTimeout(r, 30)); k + 1' }, { sessionId: 'slow' });
    assert.equal(again.isError, false, again.text);
    assert.match(again.text, /3/);

    // 串行排队：第一段 await 期间设置变量，第二段读取它（不会被并发打乱或丢变量）
    const p1 = rt.run({ program: 'const q = await new Promise(r => setTimeout(() => r(41), 80)); q' }, { sessionId: 'queue' });
    const p2 = rt.run({ program: 'q + 1' }, { sessionId: 'queue' });
    const [a, b] = await Promise.all([p1, p2]);
    assert.equal(a.isError, false, a.text); assert.match(a.text, /41/);
    assert.equal(b.isError, false, b.text); assert.match(b.text, /42/);
  } finally { rt.disposeAll(); }
});

test('cua_run_code：TypeScript 类型注解可被剥离；schema 正确', async () => {
  const { rt } = makeRuntime();
  try {
    const r = await rt.run({ program: 'const n: number = 4;\nconst f = (x: number): number => x * 2;\nf(n)' }, { sessionId: 'ts' });
    assert.equal(r.isError, false, r.text);
    assert.match(r.text, /8/);
  } finally { rt.disposeAll(); }
  assert.equal(CUA_RUN_CODE_SCHEMA.function.name, 'cua_run_code');
  assert.deepEqual(CUA_RUN_CODE_SCHEMA.function.parameters.required, ['program']);
  assert.match(CUA_RUN_CODE_SCHEMA.function.description, /cua\.observe/);
  assert.match(CUA_RUN_CODE_SCHEMA.function.description, /inspect/);
});

test('cua_run_code 接线：统一引擎/gateway/yuanshu/pi 与前端标签都注册；复用 computerTool 授权链', async () => {
  const fs = await import('node:fs');
  const read = (p) => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
  const server = read('server.mjs');
  for (const s of ['CUA_RUN_CODE_SCHEMA,', "cua_run_code: (args, ctx) => lateRefs.cuaRunCode ? lateRefs.cuaRunCode.run(args, ctx)", 'createCuaCodeRuntime({', 'initCuaRunCodeTool((Type, sessionId) => createPiCuaRunCodeTool(Type, cuaRunCode, sessionId))', 'runComputer: async (action, payload, ctx)']) {
    assert.ok(server.includes(s), `server 缺少 ${s}`);
  }
  assert.ok(server.includes("const cuaRunCode = createCuaCodeRuntime"));
  assert.ok(server.includes("const r = await computerTool(computerUse, { action, ...(payload || {}) }"));
  assert.ok(read('engine/unified-chat.mjs').includes("cuaRunCodeSchema") && read('engine/unified-chat.mjs').includes("_executeUnifiedTool('cua_run_code',args,ctx)"));
  assert.ok(read('engine/brain-regions.mjs').includes('"cua_run_code"'));
  assert.ok(read('engine/session/manager.mjs').includes('initCuaRunCodeTool') && read('engine/session/manager.mjs').includes('cuaRunCodeToolFactory('));
  assert.ok(read('engine/computer-use/tools.mjs').includes('createPiCuaRunCodeTool'));
  assert.ok(read('frontend/src/lib/work-explanation.ts').includes("cua_run_code: '执行电脑操作程序'"));
});
