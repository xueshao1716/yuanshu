import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { initSubagent } from '../../engine/subagent.mjs';
import { executeTeam, teamSopProjectionEnabled } from '../../engine/team-subagents.mjs';

// 2026-12-10：天团转人工（第 4 步）与上下文投影（第 3 步）的接线验证。
// 硬要求：默认关闭 = 行为不变；打开 allowHandoff 才写人工队列；人工回填后能继续交付。
// 投影：默认开，每个节点的 contextChars 落进 state.sopState.steps；开关关掉就回到全文 prior。

async function setup(t, replies) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'yuanshu-team-handoff-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const requests = [];
  initSubagent({ traceDir: path.join(root, 'traces'), getDefaultModel: () => ({ provider: 'fake', id: 'test' }), getFlashModel: () => null,
    modelReader: () => ({ fake: { models: [{ id: 'test', baseUrl: 'https://fake.invalid', reasoning: true }] } }),
    resolveAuth: () => ({ baseUrl: 'https://fake.invalid' }),
    authReader: () => ({ fake: { type: 'api_key', key: 'test' } }),
    httpFetch: async (_url, opts) => {
      const body = JSON.parse(opts.body); requests.push(body); const reply = replies.shift();
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: reply } }] }) };
    },
  });
  return { root, requests };
}

const REVIEW_PASS = '{"pass":true,"issues":[]}';
const REVIEW_REVISE = '{"pass":false,"issues":["缺预算"]}';
const REVIEW2_FAIL = JSON.stringify({ pass: false, issues: [], revisionChecks: [
  { id: 'R1', status: 'unresolved', quote: '', reason: '修订稿仍未写死预算，缺 R1 的修复证据' },
] });

async function listQueueFiles(root) {
  const dir = path.join(root, '工程', '待审', 'sop-handoff');
  try {
    return (await fs.readdir(dir)).filter((f) => f.endsWith('.json'));
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

test('投影默认开：每个节点把 contextChars 写进 trace，参考材料是"当前节点+合法出口"的投影', async (t) => {
  const { root, requests } = await setup(t, ['方案要点', '质疑要点', '正文成稿', REVIEW_PASS]);
  const saved = [];
  const result = await executeTeam({ task: '做三期探店脚本' }, { wsRoot: root, sessionId: 's', runId: 'proj-on', saveTeamState: (state) => saved.push(state) });
  assert.equal(result.isError, false, result.text);
  assert.equal(teamSopProjectionEnabled({}), true, '默认开');
  assert.equal(teamSopProjectionEnabled({ YUANSHU_SOP_PROJECTION: '0' }), false);

  const latest = saved.at(-1);
  assert.equal(Array.isArray(latest?.steps), true, 'state.steps 就是上下文 trace');
  for (const step of latest.steps) {
    assert.equal(typeof step.contextChars, 'number', `${step.nodeId} 缺 contextChars`);
    assert.ok(step.contextChars > 0);
  }
  // 投影后的参考材料带有节点头与合法下一步，而不是上一阶段全文原样拼接。
  const challengeSeed = JSON.stringify(requests[1].messages);
  assert.match(challengeSeed, /\[节点\] challenge/);
  assert.match(challengeSeed, /\[合法下一步\]/);
});

test('YUANSHU_SOP_PROJECTION=0：回退全文 prior，trace 不再有 contextChars', async (t) => {
  const replies = ['方案要点', '质疑要点', '正文成稿', REVIEW_PASS];
  const withProjection = await setup(t, [...replies]);
  const on = await executeTeam({ task: '做三期探店脚本' }, { wsRoot: withProjection.root, sessionId: 's', runId: 'proj-cmp-on' });
  assert.match(JSON.stringify(withProjection.requests[1].messages), /\[节点\] challenge/);

  const previous = process.env.YUANSHU_SOP_PROJECTION;
  process.env.YUANSHU_SOP_PROJECTION = '0';
  try {
    const off = await setup(t, [...replies]);
    const saved = [];
    const legacy = await executeTeam({ task: '做三期探店脚本' }, { wsRoot: off.root, sessionId: 's', runId: 'proj-cmp-off', saveTeamState: (s) => saved.push(s) });
    assert.equal(legacy.isError, false, legacy.text);
    assert.equal(on.isError, false);
    assert.doesNotMatch(JSON.stringify(off.requests[1].messages), /\[节点\] challenge/, '关掉投影后参考材料是全文 prior');
    assert.equal(saved.at(-1).steps.some((s) => Number.isFinite(s.contextChars)), false, '没投影就没有 contextChars');
  } finally {
    if (previous === undefined) delete process.env.YUANSHU_SOP_PROJECTION; else process.env.YUANSHU_SOP_PROJECTION = previous;
  }
});

test('allowHandoff 默认关闭：复核两轮不过仍然抛错结束，不写人工队列（行为不变）', async (t) => {
  const { root, requests } = await setup(t, ['方案', '质疑', '初稿', REVIEW_REVISE, '修订稿', REVIEW2_FAIL]);
  const result = await executeTeam({ task: '预算脚本' }, { wsRoot: root, sessionId: 's', runId: 'handoff-off' });
  assert.equal(result.isError, true);
  assert.match(result.text, /复核未通过/);
  assert.equal(result.handoff, undefined);
  assert.deepEqual(await listQueueFiles(root), [], '默认绝不能悄悄写人工队列');
  assert.equal(requests.length, 6);
});

test('allowHandoff=true：两轮复核不过 → 转人工写队列（带 expiresAt + resume 载荷）', async (t) => {
  const { root, requests } = await setup(t, ['方案', '质疑', '初稿', REVIEW_REVISE, '修订稿', REVIEW2_FAIL]);
  const saved = [];
  const teamState = { task: '预算脚本', stages: [], deliveryId: 'delivery-handoff', allowHandoff: true };
  const result = await executeTeam({ task: '预算脚本' }, { wsRoot: root, sessionId: 's', runId: 'handoff-on', saveTeamState: (s) => saved.push(s), teamState });
  assert.equal(result.isError, false, result.text);
  assert.equal(result.handoff, true);
  assert.ok(result.handoffId, '要能查到队列编号');
  assert.ok(Date.parse(result.expiresAt) > Date.now(), 'expiresAt 应是未来时间（默认 24h）');
  assert.match(result.text, /已转人工/);
  assert.equal(requests.length, 6, '转人工不额外发模型请求');

  const files = await listQueueFiles(root);
  assert.equal(files.length, 1);
  const record = JSON.parse(await fs.readFile(path.join(root, '工程', '待审', 'sop-handoff', files[0]), 'utf8'));
  assert.equal(record.status, 'pending');
  assert.equal(record.kind, 'sop-handoff');
  assert.equal(record.currentNodeId, 'handoff');
  assert.equal(record.resume.defaultNextId, 'done');
  assert.equal(record.expiresAt, result.expiresAt);
  assert.equal(record.runId, 'handoff-on');
  assert.ok(record.resume.slots.draft, 'resume 载荷要能带走已收集的正文');
  const state = saved.at(-1);
  assert.equal(state.sopState.currentNodeId, 'handoff');
  assert.equal(state.handoff.queueId, result.handoffId);
});

test('人工回填后继续：review2 不过也不再卡死，草稿进入验收队列', async (t) => {
  const { root, requests } = await setup(t, ['方案', '质疑', '初稿', REVIEW_REVISE, '修订稿', REVIEW2_FAIL]);
  let state = null;
  const ctx = { wsRoot: root, sessionId: 's', runId: 'handoff-reply', saveTeamState: (s) => { state = s; },
    teamState: { task: '预算脚本', stages: [], deliveryId: 'delivery-reply', allowHandoff: true } };
  const suspended = await executeTeam({ task: '预算脚本' }, ctx);
  assert.equal(suspended.handoff, true);
  assert.equal(requests.length, 6);
  // 人类在队列里批了：把回复写进续跑状态（等价于 resolveHandoff 返回的 state），再跑一次。
  state.sopState.handoffReply = '人工确认：预算按实拍补，可以交付';
  const resumed = await executeTeam({ task: '预算脚本' }, { ...ctx, teamState: state });
  assert.equal(resumed.isError, false, resumed.text);
  assert.equal(resumed.handoff, undefined, '人工回复后不再挂起');
  assert.equal(resumed.delivery?.status, 'awaiting_acceptance', '人工批准后的草稿应进入验收队列');
  assert.equal(requests.length, 6, '续跑不再发模型请求（阶段全部命中 checkpoint）');
  assert.match(await fs.readFile(path.join(root, resumed.artifact), 'utf8'), /修订稿/);
});

// 2026-12-11：allowHandoff 的开关来源。之前只验证了"显式传 true 才挂人工"，
// 但没说清谁去传——现在默认关闭，可由 YUANSHU_TEAM_HANDOFF=1 打开；显式传值优先。
test('teamHandoffEnabled：默认关，1/true/on 打开，其它值仍是关', async () => {
  const { teamHandoffEnabled } = await import('../../engine/team-subagents.mjs');
  const saved = process.env.YUANSHU_TEAM_HANDOFF;
  try {
    delete process.env.YUANSHU_TEAM_HANDOFF;
    assert.equal(teamHandoffEnabled(), false, '未设置时必须关闭（行为零变化）');
    for (const v of ['1', 'true', 'on', 'TRUE', ' On ']) {
      process.env.YUANSHU_TEAM_HANDOFF = v;
      assert.equal(teamHandoffEnabled(), true, v);
    }
    for (const v of ['0', 'false', 'off', '', 'no', 'yes']) {
      process.env.YUANSHU_TEAM_HANDOFF = v;
      assert.equal(teamHandoffEnabled(), false, v);
    }
  } finally {
    if (saved === undefined) delete process.env.YUANSHU_TEAM_HANDOFF;
    else process.env.YUANSHU_TEAM_HANDOFF = saved;
  }
});