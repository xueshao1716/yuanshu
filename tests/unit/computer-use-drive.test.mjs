import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runDesktopDrive } from '../../engine/computer-use/drive.mjs';
import { computerTool, initComputerDrive } from '../../engine/computer-use/tools.mjs';

// 2026-12-16：桌面驾驶（连续规划循环）——每步重新观察/截图 → 视觉模型输出一行 JSON 命令 →
// 经 controller 的安全门执行 → 再观察；测试用假 service/planner，不发起真实模型调用或桌面输入。

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function setup(t, { plan = [], grant = {}, actImpl } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-drive-'));
  const img = path.join(dir, 'frame.png');
  fs.writeFileSync(img, Buffer.concat([PNG_HEAD, Buffer.alloc(16)]));
  t.after(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} });
  const observed = [], acted = [], plannerInputs = [], sleepMs = [];
  let n = 0, revoked = false;
  const baseGrant = { sessionId: 's1', dryRun: false, fullScreen: true, trust: true, coordinates: true, ...grant };
  const service = {
    status: () => ({ enabled: !revoked, grant: revoked ? null : baseGrant, busy: false }),
    observe: async (sid, opts) => {
      observed.push({ sid, ...opts });
      n += 1;
      return {
        observationId: `o${n}`, width: 200, height: 100,
        window: opts?.window === 'screen' ? { fullScreen: true, title: '全屏', process: 'screen' } : { title: 'Doc', process: 'notepad' },
        screenshotPath: img,
      };
    },
    act: async (sid, args) => {
      acted.push(args);
      if (actImpl) return actImpl(args, { revoke: () => { revoked = true; } });
      return { ok: true };
    },
  };
  const planner = async (input) => {
    plannerInputs.push(input);
    const i = plannerInputs.length - 1;
    if (plan[i] === undefined) return { text: '{"action":"done","summary":"完"}' };
    return typeof plan[i] === 'function' ? plan[i](input) : { text: plan[i] };
  };
  const resolveModel = async () => ({ provider: 'deepseek', id: 'deepseek-flash' });
  return { service, planner, resolveModel, observed, acted, plannerInputs, sleepMs, baseGrant };
}

test('drive 循环：click → type → done；每步重新观察，截图作为 image_url 给规划模型', async (t) => {
  const f = setup(t, { plan: [
    '{"action":"click","x":10,"y":20}',
    '{"action":"type","text":"hello"}',
    '{"action":"done","summary":"已输入 hello"}',
  ] });
  const res = await runDesktopDrive({ service: f.service, sessionId: 's1', args: { goal: '在输入框输入 hello', window: 'screen' }, resolveModel: f.resolveModel, planner: f.planner });
  assert.equal(res.ok, true); assert.equal(res.done, true);
  assert.equal(res.summary, '已输入 hello');
  assert.equal(res.stepsTaken, 2);
  assert.equal(res.model, 'deepseek/deepseek-flash');
  assert.equal(f.observed.length, 3, '每步都重新观察（含 done 前那次）');
  assert.equal(f.observed[0].mode, 'screen'); assert.equal(f.observed[0].window, 'screen');
  assert.equal(f.acted.length, 2);
  assert.deepEqual(f.acted[0], { action: 'click', observationId: 'o1', x: 10, y: 20 });
  assert.deepEqual(f.acted[1], { action: 'type', observationId: 'o2', text: 'hello' });
  assert.equal(f.plannerInputs.length, 3);
  const msgs = f.plannerInputs[0].messages;
  assert.equal(msgs[0].role, 'system');
  const parts = msgs[1].content;
  assert.ok(parts.some((p) => p.type === 'text' && p.text.includes('在输入框输入 hello')));
  const img = parts.find((p) => p.type === 'image_url');
  assert.ok(img?.image_url?.url.startsWith('data:image/png;base64,'));
  assert.equal(f.plannerInputs[0].model.id, 'deepseek-flash');
});

test('wait 会等待并继续；ask 交回伙伴；两者都不调用 act', async (t) => {
  const f = setup(t, { plan: ['{"action":"wait","ms":400}', '{"action":"ask","question":"要用哪个账号？"}'] });
  const res = await runDesktopDrive({ service: f.service, sessionId: 's1', args: { goal: '登录' }, resolveModel: f.resolveModel, planner: f.planner, sleep: async (ms) => { f.sleepMs.push(ms); } });
  assert.equal(res.ok, true); assert.equal(res.done, false);
  assert.equal(res.needPartner, true); assert.equal(res.question, '要用哪个账号？');
  assert.deepEqual(f.sleepMs, [400]);
  assert.equal(f.acted.length, 0);
  assert.equal(f.observed.length, 2);
});

test('dry-run 授权：drive 拒绝执行（不观察不调模型）', async (t) => {
  const f = setup(t, { plan: ['{"action":"click","x":1,"y":1}'], grant: { dryRun: true } });
  await assert.rejects(() => runDesktopDrive({ service: f.service, sessionId: 's1', args: { goal: '点一下' }, resolveModel: f.resolveModel, planner: f.planner }), /试运行/);
  assert.equal(f.observed.length, 0);
  assert.equal(f.plannerInputs.length, 0);
  assert.equal(f.acted.length, 0);
});

test('授权被撤销：循环立即停止', async (t) => {
  const f = setup(t, { plan: ['{"action":"click","x":1,"y":1}', '{"action":"click","x":2,"y":2}'], actImpl: async () => ({ ok: true }) });
  // 在第一次 act 后模拟授权被撤销
  const service = {
    ...f.service,
    act: async (sid, args) => { f.acted.push(args); f.service.__revoked = true; return { ok: true }; },
    status: () => ({ enabled: !f.service.__revoked, grant: f.service.__revoked ? null : f.baseGrant, busy: false }),
  };
  await assert.rejects(() => runDesktopDrive({ service, sessionId: 's1', args: { goal: '继续点' }, resolveModel: f.resolveModel, planner: f.planner }), /授权已撤销或过期/);
  assert.equal(f.acted.length, 1);
  assert.equal(f.observed.length, 1);
});

test('伙伴拒绝/操作失败：返回 stopped 结果并带上步骤', async (t) => {
  const f = setup(t, { plan: ['{"action":"click","x":1,"y":1}'], actImpl: async () => { throw new Error('未批准或已停止，未执行操作'); } });
  const res = await runDesktopDrive({ service: f.service, sessionId: 's1', args: { goal: '点一下' }, resolveModel: f.resolveModel, planner: f.planner });
  assert.equal(res.ok, false); assert.equal(res.stopped, true);
  assert.match(res.error, /未批准/);
  assert.equal(res.stepsTaken, 0);
});

test('达到 maxSteps：停止循环并提示未完成', async (t) => {
  const f = setup(t, { plan: ['{"action":"click","x":1,"y":1}', '{"action":"click","x":2,"y":2}', '{"action":"click","x":3,"y":3}'] });
  const res = await runDesktopDrive({ service: f.service, sessionId: 's1', args: { goal: '一直点', maxSteps: 2 }, resolveModel: f.resolveModel, planner: f.planner });
  assert.equal(res.ok, true); assert.equal(res.done, false);
  assert.match(res.message, /最大步数 2/);
  assert.equal(res.stepsTaken, 2);
  assert.equal(f.acted.length, 2);
  assert.equal(f.observed.length, 2);
});

test('规划模型输出非法：抛错且不执行动作', async (t) => {
  const f = setup(t, { plan: ['我不会输出 JSON'] });
  await assert.rejects(() => runDesktopDrive({ service: f.service, sessionId: 's1', args: { goal: 'x' }, resolveModel: f.resolveModel, planner: f.planner }), /JSON/);
  assert.equal(f.acted.length, 0);
  const f2 = setup(t, { plan: ['{"action":"launch_missiles"}'] });
  await assert.rejects(() => runDesktopDrive({ service: f2.service, sessionId: 's1', args: { goal: 'x' }, resolveModel: f2.resolveModel, planner: f2.planner }), /不支持的命令/);
  const f3 = setup(t, { plan: ['hello'] });
  await assert.rejects(() => runDesktopDrive({ service: f3.service, sessionId: 's1', args: { goal: '' }, resolveModel: f3.resolveModel, planner: f3.planner }), /需要 goal/);
});

test('工具入口：computer_use action:"drive" 交给注入的驾驶处理器', async (t) => {
  let seen = null;
  initComputerDrive(async (service, args, ctx) => { seen = { args, ctx }; return { ok: true, done: true, summary: 'ok' }; });
  t.after(() => initComputerDrive(null));
  const result = await computerTool({}, { action: 'drive', goal: '打开记事本' }, { sessionId: 's1' });
  assert.match(result.text, /"done":true/);
  assert.equal(seen.args.goal, '打开记事本');
  assert.equal(seen.ctx.sessionId, 's1');
});

test('接线契约：server 用当前会话视觉模型 + unifiedChat(tools:false) 做 drive 规划；工具与面板描述齐全', () => {
  const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  for (const w of ["import { runDesktopDrive }", 'initComputerDrive(', 'modelSupportsVision', 'resolveDriveModel', 'drivePlanner', "tools: false, maxTokens: 800", 'loadSessionModelKey(sessionId)']) {
    assert.ok(server.includes(w), w);
  }
  const tools = fs.readFileSync(new URL('../../engine/computer-use/tools.mjs', import.meta.url), 'utf8');
  assert.ok(tools.includes("'drive'") && tools.includes('goal:{type:\'string\'') && tools.includes('maxSteps:{type:\'number\''));
  assert.ok(tools.includes('action:"drive"') && tools.includes('连续驾驶'));
  const schema = fs.readFileSync(new URL('../../engine/computer-use/tools.mjs', import.meta.url), 'utf8');
  assert.ok(/action:Type\.Union\(\[[^\]]*'drive'/.test(schema));
  const panel = fs.readFileSync(new URL('../../frontend/src/components/panels/ComputerUsePanel.tsx', import.meta.url), 'utf8');
  assert.ok(panel.includes('桌面驾驶') && panel.includes('maxSteps'));
  const drive = fs.readFileSync(new URL('../../engine/computer-use/drive.mjs', import.meta.url), 'utf8');
  assert.ok(drive.includes('screen') && drive.includes('dryRun') && drive.includes('service.act('));
});
