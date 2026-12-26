import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taskStageRequirements as requirements } from '../../engine/task-stage-plan.mjs';
import { createRunStore } from '../../engine/run-store.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const message = '那就重新打包四大客户端，上次打包的手机客户端闪退';
function temp(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-client-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
test('四端目标不能被模型缩减，运行记录独立于检查点', t => {
  const contract = requirements(message);
  assert.deepEqual(contract?.clients, ['win-shell', 'win-full', 'linux', 'android']);
  assert.equal(contract.device, true);
  const store = createRunStore({ rootDir: temp(t) });
  const run = store.create({ sessionId: 's', clientRequestId: 'c', message, clientContract: { clients: [] } });
  assert.deepEqual(store.get(run.id).clientContract, contract);
});
test('区分子集、问题、否定、引用和冲突', () => {
  assert.deepEqual(requirements('只重打安卓')?.clients, ['android']);
  assert.deepEqual(requirements('重新打包 Windows 完整版和 Linux 离线版')?.clients, ['win-full', 'linux']);
  assert.deepEqual(requirements('把 Windows 轻量壳重新打包')?.clients, ['win-shell']);
  assert.equal(requirements('打包安卓版')?.device, false);
  assert.match(requirements('打包安卓 9.9.9')?.block || '', /版本/);
  assert.match(requirements('打包Windows客户端')?.block || '', /明确/);
  for (const text of ['怎么打包四大客户端？', '只写开发计划，不要打包四大客户端', '先别重新打包安卓',
    '我说的“重新打包四大客户端”是什么意思', '昨天打包安卓失败了', '四大客户端打包了吗？', '聊聊天',
    '给我写个打包安卓的开发计划', '安卓打包出问题了', '打包手机壳', '你说的打包安卓是什么意思',
    '如果重新打包四大客户端会怎样', '打包安卓，先不要执行', '有人让我打包安卓']) {
    assert.equal(requirements(text), null, text);
  }
  assert.equal(requirements('生成两份独立的报告，先写生成物/对比.md，再写生成物/计划.md').minOutputs, 2);
});

import { createRunEffects } from '../../engine/run-effects.mjs';
import { createTaskStageExecution } from '../../engine/task-stage-execution.mjs';
test('普通无后台运行的消息不能触发宿主打包', () => {
  assert.equal(createTaskStageExecution({ message }), null);
});
import { packages, deviceChecks } from '../../engine/client-contract.mjs';
import { createHash } from 'node:crypto';

function fixture(t, request = message) {
  const root = temp(t);
  const effects = createRunEffects({ rootDir: root });
  const runId = 'test-run';
  effects.initialize(runId);
  const calls = [];
  const contract = requirements(request);
  const host = { root, async run(job) {
    const { action, id, version } = job;
    calls.push(action + ':' + id);
    if (action === 'build') fs.writeFileSync(job.file, id, { flag: 'wx' });
    const digest = createHash('sha256').update(fs.readFileSync(job.file)).digest('hex');
    const checks = action === 'device' ? deviceChecks : packages[id].checks;
    return { ...job, digest, arch: packages[id].arch, checks: Object.fromEntries(checks.map(k => [k, true])),
      source: 'device-lab', model: 'test', os: 'Android', workbench: version, coldStarts: 3 };
  } };
  let state;
  const start = (restored = state) => createTaskStageExecution({ runId, wsRoot: root, effects, message: request,
    contract, restored, host, save: next => { state = structuredClone(next); } });
  return { start, calls, host, effects, runId, get state() { return state; } };
}
async function finish(stage) {
  for (let i = 0; i < 25; i++) {
    const result = await stage.advance({ sandboxMode: 'workspace-write' });
    if (result) return result;
  }
  assert.fail('未按预算结束');
}
test('四端回执和真机证据全部满足才通过；重启不重打，换包失效', async t => {
  const f = fixture(t);
  const stage = f.start();
  assert.equal(typeof stage.advance, 'function');
  assert.equal((await finish(stage)).complete, true);
  assert.equal(f.calls.length, 9);
  assert.equal((await finish(f.start())).complete, true);
  assert.equal(f.calls.length, 9);
  const apk = f.state.items.android.file;
  fs.writeFileSync(apk, 'changed');
  assert.equal((await stage.check()).complete, false);
  const changed = await finish(f.start());
  assert.equal(changed.complete, false);
  assert.match(changed.message, /已变化/);
  assert.match(changed.message, /Linux 离线版/);
  assert.equal(f.calls.length, 9);
});

test('恢复时一项换包只隔离该项目，继续其余独立项目', async t => {
  const f = fixture(t);
  await f.start().advance({ sandboxMode: 'workspace-write' });
  fs.writeFileSync(f.state.items['win-shell'].file, 'changed');
  const result = await finish(f.start());
  assert.equal(result.complete, false);
  assert.match(result.message, /已变化/);
  assert.ok(f.calls.includes('inspect:linux'));
  assert.ok(f.calls.includes('device:android'));
  assert.ok(!f.calls.includes('inspect:win-shell'));
});
test('明确的多平台请求不能遗漏第二项，目标不明或版本冲突不执行', () => {
  assert.deepEqual(requirements('重打安卓，再打包 Linux')?.clients, ['linux', 'android']);
  assert.match(requirements('重打安卓，版本 9.9.9')?.block || '', /版本/);
  assert.match(requirements('打包安卓和 iOS')?.block || '', /目标/);
});
test('失败平台不阻塞独立步骤，安全复核最多三次，缺设备待测', async t => {
  const f = fixture(t);
  const run = f.host.run;
  f.host.run = async job => {
    const response = await run(job);
    if (job.id === 'win-shell') response.checks.desktop = false;
    if (job.action === 'device') return null;
    return response;
  };
  const result = await finish(f.start());
  assert.equal(result.complete, false);
  assert.match(result.message, /desktop/);
  assert.match(result.message, /真机待测/);
  assert.equal(f.calls.filter(s => s === 'inspect:win-shell').length, 3);
  assert.equal(f.calls.filter(s => s === 'build:win-shell').length, 1);
  assert.ok(f.calls.includes('inspect:linux'));
  await finish(f.start());
  assert.equal(f.calls.filter(s => s === 'inspect:win-shell').length, 3);
});
test('缺控制、缺更新、签名错误、跨运行或成功文本均不能通过', async t => {
  for (const bad of ['phoneControl', 'update', 'signature', 'runId', 'text', 'version']) {
    const f = fixture(t, '打包安卓');
    const run = f.host.run;
    f.host.run = async job => {
      const proof = await run(job);
      if (job.action !== 'inspect') return proof;
      if (bad === 'text') return '全部完成';
      if (bad in proof) proof[bad] = 'other';
      else proof.checks[bad] = false;
      return proof;
    };
    assert.equal((await finish(f.start())).complete, false, bad);
    if (bad === 'signature') assert.equal(f.calls.length, 2);
  }
});
test('取消、只读、检查点缩水及回执丢失都不重放', async t => {
  const f = fixture(t, '打包安卓');
  const stage = f.start();
  assert.equal((await stage.advance({ sandboxMode: 'read-only' })).complete, false);
  assert.equal((await f.start().advance({ signal: AbortSignal.abort() })).complete, false);
  assert.equal(f.calls.length, 0);
  assert.equal((await finish(f.start())).complete, true);
  const bad = structuredClone(f.state);
  bad.contract.clients = [];
  assert.equal((await finish(f.start(bad))).complete, false);
  f.effects.complete(f.runId, f.state.items.android.inspect, { text: '完成' });
  assert.equal((await finish(f.start())).complete, false);
  assert.equal(f.calls.length, 2);
});

test('无宿主配置不能让模型冒充构建器，未授权的脚本不启动', async t => {
  const f = fixture(t, '打包安卓');
  const root = f.host.root;
  const marker = path.join(root, 'executed');
  const file = path.join(root, 'adapter.mjs');
  fs.writeFileSync(file, "import fs from 'node:fs'; fs.writeFileSync(" + JSON.stringify(marker) + ", 'bad')");
  const { clientHost } = await import('../../engine/client-host.mjs');
  const host = clientHost({ YUANSHU_CLIENT_OUTPUT: root, YUANSHU_CLIENT_ADAPTER: file, YUANSHU_CLIENT_ADAPTER_SHA256: 'a'.repeat(64) });
  await assert.rejects(host.run({ action: 'build' }), /指纹/);
  assert.equal(fs.existsSync(marker), false);
  assert.equal(await clientHost({}).run({ action: 'build' }), null);
});

test('补齐真机记录后手动恢复只读取新记录，不重复构建', async t => {
  const f = fixture(t, '重新打包手机端，验证不闪退');
  const run = f.host.run;
  f.host.run = job => job.action === 'device' ? null : run(job);
  assert.match((await finish(f.start())).message, /真机待测/);
  f.host.run = run;
  assert.equal((await finish(f.start())).complete, true);
  assert.deepEqual(f.calls, ['build:android', 'inspect:android', 'device:android']);
});
test('预放旧包和硬链接都不能验收', async t => {
  const f = fixture(t, '打包安卓');
  fs.writeFileSync(path.join(f.host.root, 'test-run-android.apk'), 'old');
  assert.match((await finish(f.start())).message, /拒绝覆盖/);
  assert.equal(f.calls.length, 0);
  const g = fixture(t, '打包安卓');
  assert.equal((await finish(g.start())).complete, true);
  fs.linkSync(g.state.items.android.file, path.join(g.host.root, 'other'));
  assert.equal((await finish(g.start())).complete, false);
});
test('已固定指纹的适配器通过独立进程接收结构化请求', async t => {
  const root = temp(t);
  const file = path.join(root, 'adapter.mjs');
  const code = 'console.log(JSON.stringify(JSON.parse(process.argv[1])))';
  fs.writeFileSync(file, code);
  const { clientHost } = await import('../../engine/client-host.mjs');
  const host = clientHost({ YUANSHU_CLIENT_OUTPUT: root, YUANSHU_CLIENT_ADAPTER: file,
    YUANSHU_CLIENT_ADAPTER_SHA256: createHash('sha256').update(code).digest('hex') });
  const job = { action: 'inspect', id: 'linux', file: '测试' };
  assert.deepEqual(await host.run(job), job);
});

test('真实宿主不采信适配器自报的安卓验收：缺独立签名指纹不能通过', async t => {
  const root = temp(t);
  const file = path.join(root, 'adapter.mjs');
  const code = "const job = JSON.parse(process.argv[1]); console.log(JSON.stringify({ ...job, arch: 'arm64-v8a', checks: { signature: true } }))";
  fs.writeFileSync(file, code);
  const { clientHost } = await import('../../engine/client-host.mjs');
  const host = clientHost({ YUANSHU_CLIENT_OUTPUT: root, YUANSHU_CLIENT_ADAPTER: file,
    YUANSHU_CLIENT_ADAPTER_SHA256: createHash('sha256').update(code).digest('hex') });
  const apk = path.join(root, 'test-run-android.apk');
  fs.writeFileSync(apk, 'not-an-apk');
  const proof = await host.run({ action: 'inspect', runId: 'test-run', id: 'android', file: apk,
    version: requirements(message).version, digest: createHash('sha256').update('not-an-apk').digest('hex') });
  assert.equal(proof.checks.signature, false);
});

test('同一文件内容换名不能充当两个 Windows 客户端', async t => {
  const f = fixture(t, '打包 Windows 轻量壳和完整版');
  const run = f.host.run;
  f.host.run = async job => {
    const proof = await run(job);
    if (job.id === 'win-full' && job.action === 'build') {
      fs.writeFileSync(job.file, 'win-shell');
      proof.digest = createHash('sha256').update('win-shell').digest('hex');
    }
    return proof;
  };
  const result = await finish(f.start());
  assert.equal(result.complete, false);
  assert.match(result.message, /Windows 离线完整版：包或回执已变化/);
});

test('基线变化、缺回执和不完整真机记录都不能沿用通过结论', async t => {
  const f = fixture(t);
  const run = f.host.run;
  f.host.run = async job => {
    const proof = await run(job);
    if (job.action === 'device') proof.coldStarts = 2;
    return proof;
  };
  const result = await finish(f.start());
  assert.match(result.message, /三次冷启动/);
  const restored = structuredClone(f.state);
  restored.contract.baseline = 'outdated';
  const { checkClientRun } = await import('../../engine/client-delivery.mjs');
  const candidate = { id: f.runId, clientContract: restored.contract, checkpoint: { taskStages: restored } };
  assert.equal((await checkClientRun(candidate, f.effects, f.host)).reason, 'task_stage_state');
  candidate.clientContract = f.state.contract;
  candidate.checkpoint.taskStages = f.state;
  assert.equal((await checkClientRun(candidate, {}, f.host)).clientVerified, false);
});
