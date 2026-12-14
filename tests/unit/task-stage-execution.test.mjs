import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createRunEffects } from '../../engine/run-effects.mjs';
import { createTaskStageExecution, checkTaskStageCompletion } from '../../engine/task-stage-execution.mjs';
import { taskStageRequirements } from '../../engine/task-stage-plan.mjs';

const a = '输出/a.json', b = '输出/b.json', c = '输出/c.json';
const stages = [
  { id: 'draft', goal: '生成第一份', dependsOn: [], outputs: [{ path: a, check: 'json' }] },
  { id: 'second', goal: '生成第二份', dependsOn: ['draft'], outputs: [{ path: b, check: 'json' }] },
  { id: 'independent', goal: '生成独立文档', dependsOn: [], outputs: [{ path: c, check: 'json' }] },
];

function fixture(t, message = '生成并交付输出/a.json、输出/b.json和输出/c.json') {
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-stages-'));
  t.after(() => fs.rmSync(wsRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(wsRoot, '输出'));
  const runId = 'run-one';
  const effects = createRunEffects({ rootDir: wsRoot });
  effects.initialize(runId);
  let state;
  const start = (id = runId) => createTaskStageExecution({
    runId: id, wsRoot, effects, message, restored: state,
    save: next => { state = structuredClone(next); },
  });
  let serial = 0;
  const control = (run, name, args) => run.control(name, args, 'control-' + ++serial);
  const put = async (run, file, content = '{}') => {
    const key = 'write-' + ++serial;
    const result = await run.execute('write', { path: file }, async (_name, args, ctx) => {
      assert.equal(ctx.guardedStageWrite(args.path), true);
      fs.writeFileSync(path.join(wsRoot, file), content);
      return { text: 'ok', isError: false, stageWriteSnapshot: ctx.stageWriteSnapshot() };
    });
    if (!result.isError) effects.complete(runId, key, result, { toolName: 'write' });
    return result;
  };
  const check = () => checkTaskStageCompletion({ runId, wsRoot, effects, state });
  return { wsRoot, start, control, put, check, get state() { return state; } };
}

test('明确交付项不能被计划遗漏，普通咨询不用分阶段', t => {
  const f = fixture(t);
  const run = f.start();
  assert.deepEqual(taskStageRequirements('先解释 Node.js，再比较两种写法'), null);
  assert.deepEqual(taskStageRequirements('请问怎样生成输出/a.json和输出/b.json？'), null);
  assert.deepEqual(taskStageRequirements('先修复仓库，再运行测试并发布'), null);
  assert.deepEqual(taskStageRequirements('帮我生成三份报告然后发到群里'), null);
  assert.equal(taskStageRequirements('先收集资料，再把报告保存为输出/a.md').minStages, 2);
  assert.equal(f.control(run, 'task_stage_plan', { stages: stages.slice(0, 2) }).isError, true);
  assert.equal(f.state.stages.length, 0);
  assert.equal(f.control(run, 'task_stage_plan', { stages }).isError, false);
});

test('只核对 A 时不能通过两份产物，且现存文件不能替换同轮写入回执', async t => {
  const f = fixture(t, '生成并交付输出/a.json和输出/b.json');
  const run = f.start();
  const manifest = [{ ...stages[0], outputs: [...stages[0].outputs, ...stages[1].outputs] }];
  assert.equal(f.control(run, 'task_stage_plan', { stages: manifest }).isError, true);
  assert.equal(f.control(run, 'task_stage_plan', { stages: stages.slice(0, 2) }).isError, false);
  await f.put(run, a);
  assert.equal(f.control(run, 'task_stage_accept', { id: 'draft' }).isError, false);
  await f.put(run, b);
  fs.unlinkSync(path.join(f.wsRoot, b));
  assert.equal(f.control(run, 'task_stage_accept', { id: 'second' }).isError, true);
  fs.writeFileSync(path.join(f.wsRoot, b), '{"replacement":true}');
  assert.equal(f.control(run, 'task_stage_accept', { id: 'second' }).isError, true);
  assert.equal(f.check().complete, false);
});

test('重试只影响当前阶段，第三次失败保留状态并暂停', async t => {
  const f = fixture(t);
  let run = f.start();
  f.control(run, 'task_stage_plan', { stages });
  await f.put(run, a);
  assert.equal(f.control(run, 'task_stage_accept', { id: 'draft' }).isError, false);
  for (let attempt = 1; attempt <= 3; attempt++) {
    const result = f.control(run, 'task_stage_accept', { id: 'second' });
    assert.equal(result.isError, true);
    assert.equal(f.state.stages[0].status, 'passed');
    assert.equal(f.state.stages[1].attempts, Math.min(3, attempt + 1));
    run = f.start();
  }
  assert.match(run.blocker(), /second/);
  assert.equal((await f.put(run, b)).isError, true);
});

test('最终检查定位改动；恢复时失效范围包含依赖，保留独立阶段', async t => {
  const f = fixture(t);
  const run = f.start();
  f.control(run, 'task_stage_plan', { stages });
  for (const [index, file] of [a, b, c].entries()) {
    await f.put(run, file);
    assert.equal(f.control(run, 'task_stage_accept', { id: stages[index].id }).isError, false);
  }
  assert.equal(f.check().complete, true);
  fs.writeFileSync(path.join(f.wsRoot, a), '{"userEdit":true}');
  assert.equal(f.check().complete, false);
  const resumed = f.start();
  assert.match(resumed.blocker(), /a\.json/);
  assert.deepEqual(f.state.stages.map(s => s.status), ['invalidated', 'invalidated', 'passed']);
  assert.equal((await f.put(resumed, a)).isError, true);
  assert.equal(fs.readFileSync(path.join(f.wsRoot, a), 'utf8'), '{"userEdit":true}');
});
