import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { createUpdateRestart } from '../../engine/update-restart.mjs';

const root = 'D:\\元枢 Test\\app';
const node = 'D:\\元枢 Test\\runtime\\node\\node.exe';
const script = 'D:\\元枢 Test\\launcher\\service.cjs';
function fixture() {
  const runtime = {
    platform: 'win32', pid: 33, ppid: 22, cwd: () => root, execPath: node,
    argv: [node, root + '\\server.mjs'],
    env: { YUANSHU_APP: root, YUANSHU_RUNTIME: 'D:\\元枢 Test\\runtime',
      YUANSHU_CWD: 'E:\\数据', YUANSHU_LAN: '1' },
  };
  const evidence = {
    servicePid: 11, state: 'Running', hostPath: 'D:\\元枢 Test\\launcher\\YuanshuServiceHost.exe',
    parentPid: 22, parentHostPid: 11, parentPath: node, command: '"' + node + '" "' + script + '"',
    hostStarted: 100, parentStarted: 110, serverStarted: 120,
    guardOwner: 22, serverOwner: 33, address: '::',
  };
  const effects = [], logs = [];
  const options = {
    kind: 'install', root, runtime, inspect: async () => evidence,
    exit: code => effects.push(['exit', code]), delayMs: 1, log: line => logs.push(line),
    // Tripwires for the old port-only / detached-spawn fallback.
    alive: async () => true, spawn: () => effects.push(['spawn']),
  };
  return { options, evidence, runtime, effects, logs };
}

test('任务托管、未知、源码均留在原进程，不拉起守护，即使守护端口碰巧开放', async () => {
  for (const kind of ['git', undefined, 'task', 'install']) {
    const { options, evidence, effects, logs } = fixture();
    options.kind = kind;
    evidence.parentHostPid = 99; // wscript, not the running SCM service
    if (kind === 'git') options.alive = async () => false;
    const result = await createUpdateRestart(options)();
    await wait(10);
    assert.deepEqual(effects, []);
    assert.equal(result, false);
    assert.match(logs.join(''), /手动重启|人工重启/);
  }
});

test('安装目录、服务链、日志工作区、监听归属或探测结果有疑点时均拒绝退出', async () => {
  const cases = [
    f => { f.options.kind = 'git'; },
    f => { f.options.kind = undefined; },
    f => { f.runtime.platform = 'linux'; },
    f => { f.runtime.cwd = () => 'C:\\other'; },
    f => { f.runtime.argv[1] = 'C:\\other\\server.mjs'; },
    f => { f.runtime.execPath = 'C:\\node.exe'; },
    f => { f.runtime.env.YUANSHU_APP = 'C:\\other'; },
    f => { f.runtime.env.YUANSHU_RUNTIME = 'C:\\other'; },
    f => { f.runtime.env.YUANSHU_CWD = 'relative'; },
    f => { f.runtime.env.YUANSHU_PORT = '8888'; },
    f => { delete f.runtime.env.YUANSHU_LAN; },
    f => { f.evidence.state = 'Stopped'; },
    f => { f.evidence.hostPath = 'C:\\other\\launcher\\YuanshuServiceHost.exe'; },
    f => { f.evidence.command += ' --other'; },
    f => { f.evidence.command = '"' + node + '" "C:\\other\\launcher\\service.cjs"'; },
    f => { f.evidence.parentPath = 'C:\\node.exe'; },
    f => { f.evidence.parentPid = 99; },
    f => { f.evidence.hostStarted = '1'; },
    f => { f.evidence.parentStarted = null; },
    f => { f.evidence.hostStarted = 111; },
    f => { f.evidence.parentStarted = 121; },
    f => { f.evidence.guardOwner = 44; },
    f => { f.evidence.serverOwner = 44; },
    f => { f.evidence.address = '127.0.0.1'; },
    f => { f.options.inspect = async () => { throw new Error('access denied'); }; },
    f => { f.options.inspect = async () => null; },
  ];
  await Promise.all(cases.map(async mutate => {
    const f = fixture();
    mutate(f);
    assert.equal(await createUpdateRestart(f.options)(), false, String(mutate));
    await wait(10);
    assert.deepEqual(f.effects, [], String(mutate));
  }));
});

test('仅交还已核实的同目录安装版服务守护，保留显式本机监听、工作区和日志', async () => {
  for (const host of ['::', '127.0.0.1']) {
    const { options, effects, runtime, evidence } = fixture();
    if (host === '127.0.0.1') runtime.env.YUANSHU_HOST = host;
    evidence.address = host;
    Object.freeze(runtime.env);
    assert.equal(await createUpdateRestart(options)(), true);
    assert.deepEqual(effects, []);
    await wait(10);
    assert.deepEqual(effects, [['exit', 0]]);
  }
});

test('等待响应发出时守护消失，退出前复核失败仍保留原进程', async () => {
  const { options, evidence, effects, logs } = fixture();
  let cancelled = 0;
  options.onCancel = () => { cancelled++; };
  assert.equal(await createUpdateRestart(options)(), true);
  evidence.guardOwner = null;
  await wait(10);
  assert.equal(cancelled,1);
  assert.deepEqual(effects, []);
  assert.match(logs.join(''), /手动重启|人工重启/);
});

test('等待退出时工作区或日志目标变化也不能交给原守护', async () => {
  const { options, runtime, effects } = fixture();
  assert.equal(await createUpdateRestart(options)(), true);
  runtime.env.YUANSHU_CWD = 'E:\\其他工作区';
  await wait(10);
  assert.deepEqual(effects, []);
});

test('退出前新任务开始或检查失败时取消重启并解锁', async () => {
  for (const check of [() => false, () => { throw Error('状态不可读'); }]) {
    const { options, effects } = fixture();
    let idle = true;
    options.isIdle = () => idle || check();
    options.onCancel = () => effects.push('cancelled');
    assert.equal(await createUpdateRestart(options)(), true);
    idle = false;
    await wait(12);
    assert.deepEqual(effects, ['cancelled']);
  }
});
