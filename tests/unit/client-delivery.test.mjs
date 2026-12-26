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
    '我说的“重新打包四大客户端”是什么意思', '昨天打包安卓失败了', '四大客户端打包了吗？', '聊聊天']) {
    assert.equal(requirements(text), null, text);
  }
  assert.equal(requirements('生成两份独立的报告，先写生成物/对比.md，再写生成物/计划.md').minOutputs, 2);
});
