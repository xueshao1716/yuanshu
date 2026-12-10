import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { initSubagent } from '../../engine/subagent.mjs';
import { executeTeam, teamSopEnabled, DELEGATE_TEAM_TOOL } from '../../engine/team-subagents.mjs';

// 2026-12-10：天团执行器改走 SOP runner 的接线验证。
// 硬要求是"调用方/前端不感知"：阶段顺序、子任务次数、checkpoint 索引、返回结构都与老硬编码
// 路径一致；YUANSHU_TEAM_SOP=0 能一键回退做对照。

async function setup(t, replies) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'yuanshu-team-sop-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const requests = [];
  initSubagent({ traceDir: path.join(root, 'traces'), getDefaultModel: () => ({ provider: 'fake', id: 'test' }), getFlashModel: () => null,
    modelReader: () => ({ fake: { models: [{ id: 'test', baseUrl: 'https://fake.invalid', reasoning: true }] } }),
    resolveAuth: () => ({ baseUrl: 'https://fake.invalid' }),
    authReader: () => ({ fake: { type: 'api_key', key: 'test' } }),
    httpFetch: async (_url, opts) => {
      const body = JSON.parse(opts.body); requests.push(body); const reply = replies.shift();
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: body.messages[0].content.includes('输出必须严格为 JSON') ? JSON.stringify({ result: reply, evidence: [], confidence: .8 }) : reply } }] }) };
    },
  });
  return { root, requests };
}

// 子任务的首行是 `${label}：${instruction}`，从这里还原真实阶段顺序。
const labelsOf = (requests) => requests.map((r) => (/^([^\n：]{1,12})：/.exec(String(r.messages.at(-1).content)) || [])[1] || `?${r.messages.at(-1).content.slice(0, 12)}`);
const REVIEW_PASS = '{"pass":true,"issues":[]}';
const REVIEW_REVISE = '{"pass":false,"issues":["缺预算"]}';
const REVIEW2_PASS = JSON.stringify({ pass: true, issues: [], revisionChecks: [
  { id: 'R1', status: 'resolved', quote: '修订稿', reason: '补了预算' },
] });

test('SOP 路径阶段顺序 = IDEA→CHALLENGE→EXEC→REVIEW，通过后直接交付', async (t) => {
  const { root, requests } = await setup(t, ['方案要点', '质疑要点', '正文成稿', REVIEW_PASS]);
  const result = await executeTeam({ task: '做三期探店脚本' }, { wsRoot: root, sessionId: 's', runId: 'sop-pass' });
  assert.equal(result.isError, false, result.text);
  assert.deepEqual(labelsOf(requests), ['IDEA', 'CHALLENGE', 'EXEC', 'REVIEW']);
  assert.equal(requests.length, 4);
  assert.match(JSON.stringify(requests[3].messages), /正文成稿/, '复核必须看到正文');
  assert.ok(result.artifact, '走完 SOP 仍要产出交付文件');
});

test('YUANSHU_TEAM_SOP=0 回退老硬编码路径，顺序/次数/返回结构一致', async (t) => {
  const replies = ['方案要点', '质疑要点', '正文成稿', REVIEW_PASS];
  const sop = await setup(t, [...replies]);
  const viaSop = await executeTeam({ task: '做三期探店脚本' }, { wsRoot: sop.root, sessionId: 's', runId: 'cmp' });

  const old = await setup(t, [...replies]);
  const previous = process.env.YUANSHU_TEAM_SOP;
  process.env.YUANSHU_TEAM_SOP = '0';
  let viaOld;
  try { viaOld = await executeTeam({ task: '做三期探店脚本' }, { wsRoot: old.root, sessionId: 's', runId: 'cmp' }); }
  finally { if (previous === undefined) delete process.env.YUANSHU_TEAM_SOP; else process.env.YUANSHU_TEAM_SOP = previous; }

  assert.equal(teamSopEnabled({}), true, '默认走 SOP');
  assert.equal(teamSopEnabled({ YUANSHU_TEAM_SOP: '0' }), false);
  assert.deepEqual(labelsOf(old.requests), labelsOf(sop.requests), '回退路径阶段顺序不变');
  assert.equal(old.requests.length, sop.requests.length);
  assert.deepEqual(Object.keys(viaOld).sort(), Object.keys(viaSop).sort(), '返回结构不变');
  assert.equal(viaOld.isError, false);
  assert.equal(viaSop.isError, false);
  assert.equal(DELEGATE_TEAM_TOOL.function.name, 'delegate_team', '工具名不动');
});

test('复核不通过 → revise → review2 → done，子任务次数与老路径相同（6 次）', async (t) => {
  const { root, requests } = await setup(t, ['方案', '质疑', '初稿', REVIEW_REVISE, '修订稿', REVIEW2_PASS]);
  const result = await executeTeam({ task: '预算脚本' }, { wsRoot: root, sessionId: 's', runId: 'sop-revise' });
  assert.equal(result.isError, false, result.text);
  assert.deepEqual(labelsOf(requests), ['IDEA', 'CHALLENGE', 'EXEC', 'REVIEW', 'EXEC修订', 'REVIEW']);
  assert.equal(requests.length, 6);
  assert.match(JSON.stringify(requests[4].messages), /缺预算/, '修订阶段要拿到复核清单');
  assert.match(JSON.stringify(requests[5].messages), /缺预算/, '二次复核要逐项核销旧意见');
  assert.match(await fs.readFile(path.join(root, result.artifact), 'utf8'), /修订稿/);
});

test('续跑：sopState 停在 revise 时只补跑修订与终审，已完成的 4 个阶段不发模型', async (t) => {
  const { root, requests } = await setup(t, ['修订稿', REVIEW2_PASS]);
  const child = (id, label) => ({ id, role: 'planner', label, done: true });
  const teamState = {
    task: '预算脚本', deliveryId: 'delivery-resume',
    stages: [
      { label: 'IDEA', result: '旧方案', child: child('c0', 'IDEA') },
      { label: 'CHALLENGE', result: '旧质疑', child: child('c1', 'CHALLENGE') },
      { label: 'EXEC', result: '旧稿标记', child: child('c2', 'EXEC') },
      { label: 'REVIEW', result: REVIEW_REVISE, child: child('c3', 'REVIEW') },
    ],
    sopState: {
      sopId: 'team-general-pipeline', currentNodeId: 'revise', steps: [], done: false,
      slots: { prior: ['旧方案', '旧质疑'], draft: '旧稿标记', issues: ['缺预算'], verdict: { pass: false, issues: ['缺预算'] } },
    },
  };
  const result = await executeTeam({ task: '预算脚本' }, { wsRoot: root, sessionId: 's', runId: 'sop-resume', teamState });
  assert.equal(result.isError, false, result.text);
  assert.deepEqual(labelsOf(requests), ['EXEC修订', 'REVIEW'], '续跑只补当前节点之后的阶段');
  assert.equal(result.delivery.evidence.children.length, 6, '已完成的子任务记录要补回到交付证据');
  assert.match(await fs.readFile(path.join(root, result.artifact), 'utf8'), /修订稿/);
});

test('兼容老 checkpoint（只有 state.stages、没有 sopState）：从 REVIEW 继续，一次调用收尾', async (t) => {
  const { root, requests } = await setup(t, [REVIEW_PASS]);
  const child = (id, label) => ({ id, role: 'planner', label, done: true });
  const teamState = {
    task: '预算脚本', deliveryId: 'delivery-legacy',
    stages: [
      { label: 'IDEA', result: '旧方案', child: child('c0', 'IDEA') },
      { label: 'CHALLENGE', result: '旧质疑', child: child('c1', 'CHALLENGE') },
      { label: 'EXEC', result: '旧稿标记', child: child('c2', 'EXEC') },
    ],
  };
  const result = await executeTeam({ task: '预算脚本' }, { wsRoot: root, sessionId: 's', runId: 'sop-legacy', teamState });
  assert.equal(result.isError, false, result.text);
  assert.deepEqual(labelsOf(requests), ['REVIEW']);
  assert.equal(result.delivery.evidence.children.length, 4, '老 stages 的 3 个子任务 + 本次 REVIEW');
  assert.match(JSON.stringify(requests[0].messages), /旧稿标记/, 'EXEC 结果从 checkpoint 复用，不是重跑');
});
