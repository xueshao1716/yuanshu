import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

// 2026-12-16：快速风险判断（学 Freefall 的 yes/no 决策通道）。
// 免逐步确认（trust）时先问辅助模型「是否可能不可逆」；危险 → 强制单步确认；不可用/超时 → fail-open。

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const tick = () => new Promise((resolve) => setImmediate(resolve));

function fixture(t, riskCheck) {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-cu-risk-'));
  let now = 1000;
  const calls = [], pushes = [], riskCalls = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Doc', process: 'notepad', foreground: true };
  const adapter = {
    supported: true,
    windows: async () => [winA],
    foreground: async () => winA,
    observe: async (w) => ({ window: w, elements: [{ id: '1.2', name: 'Send', type: 'Button', value: '', actions: ['click', 'type', 'scroll'] }] }),
    screen: async (w, opts) => { fs.writeFileSync(opts.outPath, Buffer.concat([PNG_HEAD, Buffer.alloc(8)])); return { width: 100, height: 50, bounds: { x: 0, y: 0, width: 100, height: 50 } }; },
    act: async (args) => { calls.push(args); return { ok: true }; },
  };
  const wrapped = riskCheck ? async (info) => { riskCalls.push(info); return riskCheck(info); } : null;
  const service = createComputerUse({ adapter, registry, now: () => now, sessionExists: (s) => s === 's1', wsRoot,
    push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {}, escStop: false, riskCheck: wrapped });
  t.after(() => { try { service.stop(); } catch {} try { registry.cancelAll('s1'); } catch {} try { fs.rmSync(wsRoot, { recursive: true, force: true }); } catch {} });
  return { service, calls, pushes, riskCalls };
}

test('trust + 快判危险：坐标点击被强制弹单步确认，批准后才执行', async (t) => {
  const f = fixture(t, async () => ({ dangerous: true, reason: '删除按钮，可能不可逆', model: 'aux/flash' }));
  await f.service.grant({ sessionId: 's1', trust: true, coordinates: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  const job = f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 10, y: 10 });
  await tick();
  assert.equal(f.calls.length, 0, '判危险后不得直接执行');
  const card = f.pushes.find((p) => p.type === 'confirm');
  assert.ok(card, '应弹出单步确认卡');
  assert.match(card.data.reason, /快速判断/);
  assert.match(card.data.reason, /删除按钮/);
  registry.settle('s1', card.data.id, true);
  const out = await job;
  assert.equal(out.ok, true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.riskCalls.length, 1);
  assert.equal(f.riskCalls[0].action, 'click');
});

test('trust + 快判不危险：输入仍需确认；type 的文字不外发给快判', async (t) => {
  const f = fixture(t, async () => ({ dangerous: false, reason: '普通输入', model: 'aux/flash' }));
  await f.service.grant({ sessionId: 's1', trust: true, coordinates: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  const out = await approveStep(f.service.act('s1', { action: 'type', observationId: seen.observationId, text: 'secret-123' }));
  assert.equal(out.ok, true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.pushes.length, 1, '模型不得放行输入');
  assert.equal(f.riskCalls.length, 1);
  assert.equal(f.riskCalls[0].action, 'type');
  assert.ok(!JSON.stringify(f.riskCalls[0]).includes('secret-123'), '输入正文不得发给快判模型');
});

test('trust + 快判不可用/抛错：必须人工确认', async (t) => {
  const f = fixture(t, async () => { throw new Error('aux timeout'); });
  await f.service.grant({ sessionId: 's1', trust: true, coordinates: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  const out = await approveStep(f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 5, y: 5 }));
  assert.equal(out.ok, true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.pushes.length, 1);
  // 无模型同样必须人工确认。
  const f2 = fixture(t, async () => null);
  await f2.service.grant({ sessionId: 's1', trust: true, coordinates: true });
  const s2 = await f2.service.observe('s1', { mode: 'screen' });
  await approveStep(f2.service.act('s1', { action: 'click', observationId: s2.observationId, x: 5, y: 5 }));
  assert.equal(f2.calls.length, 1);
});

test('非 trust：本来就要确认，不调用快判；树模式 trust + 危险也强制确认', async (t) => {
  const f = fixture(t, async () => ({ dangerous: true, reason: '提交', model: 'aux/flash' }));
  await f.service.grant({ sessionId: 's1', coordinates: true });
  const seen = await f.service.observe('s1', { mode: 'screen' });
  const job = f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 1, y: 1 });
  await tick();
  assert.equal(f.riskCalls.length, 0, '非 trust 不该调用快判');
  const card = f.pushes.find((p) => p.type === 'confirm');
  assert.ok(card);
  registry.settle('s1', card.data.id, true);
  await job;
  assert.equal(f.calls.length, 1);
  // 树模式
  const g = fixture(t, async () => ({ dangerous: true, reason: '提交按钮', model: 'aux/flash' }));
  await g.service.grant({ sessionId: 's1', trust: true });
  const tree = await g.service.observe('s1');
  const job2 = g.service.act('s1', { action: 'click', observationId: tree.observationId, elementId: '1.2' });
  await tick();
  assert.equal(g.riskCalls.length, 1);
  assert.match(g.riskCalls[0].window, /Doc/);
  const card2 = g.pushes.find((p) => p.type === 'confirm');
  assert.ok(card2, '树模式危险操作也应强制确认');
  assert.match(card2.data.reason, /快速判断/);
  registry.settle('s1', card2.data.id, true);
  await job2;
  assert.equal(g.calls.length, 1);
});

test('接线契约：server 用 callAux 做 computer-risk 快判并注入 riskCheck；面板有说明', () => {
  const server = fs.readFileSync(new URL('../../server.mjs', import.meta.url), 'utf8');
  assert.match(server, /kind:\s*'computer-risk'/);
  assert.match(server, /riskCheck:\s*computerRiskCheck/);
  assert.match(server, /createComputerUse\(\{[\s\S]*?riskCheck:\s*computerRiskCheck/);
  const ctrl = fs.readFileSync(new URL('../../engine/computer-use/controller.mjs', import.meta.url), 'utf8');
  assert.ok(ctrl.includes('riskVerdict') && ctrl.includes('【快速判断】') && ctrl.includes('riskCheck = null'));
  const panel = fs.readFileSync(new URL('../../frontend/src/components/panels/ComputerUsePanel.tsx', import.meta.url), 'utf8');
  assert.ok(panel.includes('辅助模型快判') && panel.includes('仍需确认') && panel.includes('连续导航'));
});
