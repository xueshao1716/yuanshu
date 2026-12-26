import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import { computerTool } from '../../engine/computer-use/tools.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

const tick = () => new Promise(resolve => setImmediate(resolve));
const cardPushes = f => f.pushes.filter(p => p.type === 'confirm' && p.data?.toolName === 'computer-grant');

function fixture() {
  let now = 1000;
  const calls = [], pushes = [], observedWindows = [];
  const winA = { handle: '100', pid: 10, started: 'start', title: 'Canvas', process: 'paint', foreground: true };
  const winB = { handle: '200', pid: 20, started: 'start', title: 'Other', process: 'notepad' };
  let list = [winA, winB];
  let fg = winA;
  const adapter = {
    supported: true,
    windows: async () => list,
    foreground: async () => fg,
    observe: async w => { observedWindows.push(w); return { window: w, elements: [{ id: '1.2', name: 'Body', type: 'Edit', value: 'before', actions: ['type', 'click'] }] }; },
    act: async args => { calls.push(args); return { ok: true }; },
  };
  const service = createComputerUse({ adapter, registry, now: () => now, sessionExists: s => s === 's1' || s === 's2',
    push: (sid, type, data) => pushes.push({ sid, type, data }), log: () => {} });
  return { service, adapter, calls, pushes, observedWindows, winA, winB,
    setList: l => { list = l; }, setForeground: w => { fg = w; },
    async grantObserve(opts = {}) { await service.grant({ sessionId: 's1', ...opts }); return service.observe('s1'); } };
}
function cleanup(t, f) {
  t.after(() => { try { f.service.stop(); } catch {} try { registry.cancelAll('s1'); registry.cancelAll('s2'); } catch {} });
}

test('授权不需要窗口：grant 忽略旧 windowId，status.grant 不含 window', async t => {
  const f = fixture(); cleanup(t, f);
  assert.equal(f.service.status().enabled, false);
  const st = await f.service.grant({ sessionId: 's1', windowId: 'stale-window', trust: false, coordinates: false });
  assert.equal(st.enabled, true);
  assert.equal(st.grant.sessionId, 's1');
  assert.equal(st.grant.scope, 'desktop');
  assert.equal('window' in st.grant, false);
  assert.equal(st.grant.trust, false);
  assert.equal(st.grant.coordinates, false);
  assert.equal(st.grant.expiresAt, 1000 + 30 * 60000);
  // 授权路径既不读窗口列表，也不弹卡
  assert.equal(f.calls.length, 0);
  assert.equal(f.pushes.length, 0);
  // selectWindow 已移除：切换目标窗口不再是授权的一部分
  assert.equal(typeof f.service.selectWindow, 'undefined');
});

test('observe 默认前台：不传 window 用 adapter.foreground 的结果，并锁定进 observation.window', async t => {
  const f = fixture(); cleanup(t, f);
  await f.service.grant({ sessionId: 's1' });
  f.setForeground(f.winB); // 注入前台窗口
  const seen = await f.service.observe('s1');
  assert.equal(seen.window.handle, '200');
  assert.equal(seen.window.title, 'Other');
  assert.equal(f.observedWindows.at(-1).handle, '200');
  assert.equal(f.observedWindows.length, 1);
  // 动作理由与 native 调用都用 observation.window（Other），不是前台的最新值或 grant 上的窗口
  f.setForeground(f.winA);
  const job = f.service.act('s1', { action: 'click', observationId: seen.observationId, elementId: '1.2' });
  await tick();
  const p = registry.list().find(x => x.toolName === 'computer-use');
  assert.ok(p);
  assert.match(p.reason, /Other/);
  registry.settle('s1', p.id, true);
  await job;
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].window.handle, '200');
  assert.equal(cardPushes(f).length, 0);
});

test('observe 指定窗口：id / 标题 / 进程 / handle 都可；歧义与找不到报错清楚', async t => {
  const f = fixture(); cleanup(t, f);
  await f.service.grant({ sessionId: 's1' });
  const list = await f.service.windows();
  assert.ok(list.every(w => w.id && w.title && w.process));
  assert.equal(list.find(w => w.foreground === true).title, 'Canvas');
  let seen = await f.service.observe('s1', { window: list[1].id });
  assert.equal(seen.window.handle, '200');
  seen = await f.service.observe('s1', { window: 'Other' }); // 完整标题
  assert.equal(seen.window.handle, '200');
  seen = await f.service.observe('s1', { window: 'notepad' }); // 进程名
  assert.equal(seen.window.handle, '200');
  seen = await f.service.observe('s1', { window: 'Canvas' });
  assert.equal(seen.window.handle, '100');
  seen = await f.service.observe('s1', { window: '200' }); // handle
  assert.equal(seen.window.handle, '200');
  // 同一个窗口重复观察也正常（不要求必须换窗口）
  const again = await f.service.observe('s1', { window: 'Canvas' });
  assert.equal(again.window.handle, '100');
  // 歧义：同一标题命中两个窗口 → 报错并列出来，不随便挑
  f.setList([
    { handle: '300', pid: 30, started: 'start', title: 'Same', process: 'paint' },
    { handle: '400', pid: 40, started: 'start', title: 'Same', process: 'paint' },
  ]);
  await assert.rejects(() => f.service.observe('s1', { window: 'Same' }), err => /多个可操作窗口/.test(err.message) && /w[0-9a-f]{8}/.test(err.message));
  // 找不到：提示先列窗口/切前台
  await assert.rejects(() => f.service.observe('s1', { window: 'NoSuchWindow' }), err => /找不到匹配的窗口/.test(err.message) && /windows/.test(err.message));
  // 过期/伪造的列表 id：明确说列表已刷新
  await assert.rejects(() => f.service.observe('s1', { window: 'wdeadbeef' }), /已过期或不存在/);
  assert.equal(f.calls.length, 0);
});

test('前台是黑名单/读不到时明确报错，不随便挑别的窗口；指定窗口仍可用', async t => {
  const f = fixture(); cleanup(t, f);
  await f.service.grant({ sessionId: 's1' });
  const before = f.observedWindows.length;
  f.adapter.foreground = async () => { throw new Error('Blocked high-risk application'); };
  await assert.rejects(() => f.service.observe('s1'), err => /无法确定前台窗口/.test(err.message) && /安全界面/.test(err.message) && /windows/.test(err.message));
  assert.equal(f.observedWindows.length, before);
  f.adapter.foreground = async () => null;
  await assert.rejects(() => f.service.observe('s1'), /无法确定前台窗口/);
  assert.equal(f.observedWindows.length, before);
  // 无法用默认前台时，显式指定窗口照常工作
  const seen = await f.service.observe('s1', { window: 'Canvas' });
  assert.equal(seen.window.handle, '100');
  assert.equal(f.observedWindows.length, before + 1);
  // 没有 foreground 方法的旧适配器：靠 windows() 里的 foreground 标记兜底
  delete f.adapter.foreground;
  f.setList([{ ...f.winA, foreground: false }, { ...f.winB, foreground: true }]);
  const viaList = await f.service.observe('s1');
  assert.equal(viaList.window.handle, '200');
  // 列表里没有前台标记（例如前台被拦截）→ 报错而不是挑第一个
  f.setList([{ ...f.winA, foreground: false }, { ...f.winB, foreground: false }]);
  await assert.rejects(() => f.service.observe('s1'), /无法确定前台窗口/);
});

test('动作绑定 observation.window（不是 grant）；换窗口后旧 observation 失效', async t => {
  const f = fixture(); cleanup(t, f);
  await f.service.grant({ sessionId: 's1', trust: true });
  const a = await f.service.observe('s1', { window: 'Canvas' });
  assert.equal(a.window.handle, '100');
  await approveStep(f.service.act('s1', { action: 'click', observationId: a.observationId, elementId: '1.2' }));
  assert.equal(f.calls.at(-1).window.handle, '100');
  const b = await f.service.observe('s1', { window: 'Other' });
  assert.equal(b.window.handle, '200');
  await approveStep(f.service.act('s1', { action: 'click', observationId: b.observationId, elementId: '1.2' }));
  assert.equal(f.calls.at(-1).window.handle, '200');
  // 旧 observationId 已失效，不能再对旧窗口/新窗口动作
  await assert.rejects(() => f.service.act('s1', { action: 'click', observationId: a.observationId, elementId: '1.2' }), /观察/);
  assert.equal(f.calls.length, 2);
  // 授权本身没有窗口，换观察窗口不改变授权
  const st = f.service.status();
  assert.equal(st.enabled, true);
  assert.equal(st.grant.sessionId, 's1');
  assert.equal('window' in st.grant, false);
});

test('未授权时 observe 弹 computer-grant 卡；批准后用安全默认授权并继续本次调用', async t => {
  const f = fixture(); cleanup(t, f);
  const job = f.service.observe('s1');
  await tick();
  assert.equal(f.observedWindows.length, 0);
  const cards = cardPushes(f);
  assert.equal(cards.length, 1);
  const card = cards[0];
  assert.equal(card.sid, 's1');
  assert.equal(card.data.sessionId, 's1');
  assert.ok(card.data.id);
  assert.ok(card.data.expiresAt > 1000);
  for (const word of ['会话级', '30 分钟', '坐标', '确认']) assert.ok(card.data.reason.includes(word), word);
  assert.equal(registry.list().filter(x => x.toolName === 'computer-grant').length, 1);
  // 等卡期间：未授权、忙；面板的单步 pending 不把授权卡混进来
  assert.equal(f.service.status().enabled, false);
  assert.equal(f.service.status().busy, true);
  assert.equal(f.service.status().pending.length, 0);
  // 批准 → 建立 grant 并继续这次 observe
  registry.settle('s1', card.data.id, true);
  const seen = await job;
  assert.ok(seen.observationId);
  assert.equal(seen.window.handle, '100');
  assert.equal(f.observedWindows.length, 1);
  const st = f.service.status();
  assert.equal(st.enabled, true);
  assert.equal(st.grant.sessionId, 's1');
  assert.equal(st.grant.trust, false, '弹卡默认保留逐步确认');
  assert.equal(st.grant.coordinates, true, '弹卡默认允许截图坐标（每步仍确认）');
  assert.equal(st.grant.expiresAt, 1000 + 30 * 60000);
  assert.equal('window' in st.grant, false);
  assert.equal(st.busy, false);
  assert.equal(registry.hasPending('s1'), false);
});

test('拒绝授权卡 → 报清楚错误、不建授权、不执行；原有会话授权不受影响', async t => {
  // 无授权时直接拒绝
  const f = fixture(); cleanup(t, f);
  const job = f.service.observe('s1');
  await tick();
  const card = cardPushes(f)[0];
  assert.ok(card);
  assert.equal(f.pushes.filter(p => p.data?.toolName === 'computer-use').length, 0);
  registry.settle('s1', card.data.id, false);
  await assert.rejects(job, err => /未授权/.test(err.message) && /拒绝/.test(err.message) && /未执行/.test(err.message));
  assert.equal(f.observedWindows.length, 0);
  assert.equal(f.calls.length, 0);
  assert.equal(f.service.status().enabled, false);
  assert.equal(f.service.status().busy, false);
  assert.equal(registry.hasPending('s1'), false);

  // 会话 s2 拿着 s1 的 observation 调用 act：弹 s2 的授权卡；拒绝不影响 s1 的授权
  const g = fixture(); cleanup(t, g);
  const seen = await g.grantObserve({ trust: true });
  const before = g.pushes.length;
  const actJob = g.service.act('s2', { action: 'click', observationId: seen.observationId, elementId: '1.2' });
  await tick();
  assert.equal(g.pushes.length, before + 1);
  const actCard = cardPushes(g).at(-1);
  assert.equal(actCard.sid, 's2');
  assert.equal(g.calls.length, 0);
  registry.settle('s2', actCard.data.id, false);
  await assert.rejects(actJob, err => /未授权/.test(err.message) && /拒绝/.test(err.message));
  assert.equal(g.calls.length, 0);
  assert.equal(g.service.status().grant.sessionId, 's1');
  // 批准 s2 后，旧观察属于已作废的授权：要求重新观察，不执行动作
  const actJob2 = g.service.act('s2', { action: 'click', observationId: seen.observationId, elementId: '1.2' });
  await tick();
  const actCard2 = cardPushes(g).at(-1);
  assert.equal(actCard2.data.toolName, 'computer-grant');
  registry.settle('s2', actCard2.data.id, true);
  await assert.rejects(actJob2, /重新观察|观察已/);
  assert.equal(g.calls.length, 0);
  assert.equal(g.service.status().grant.sessionId, 's2');
});

test('授权卡超时/取消 → 报错、不执行、不残留 pending', async t => {
  // 调用方取消（中止/停止）→ 卡片一并 settle
  const f = fixture(); cleanup(t, f);
  const ctrl = new AbortController();
  const job = f.service.observe('s1', { signal: ctrl.signal });
  await tick();
  assert.equal(cardPushes(f).length, 1);
  assert.equal(registry.hasPending('s1'), true);
  ctrl.abort();
  await assert.rejects(job, err => /未授权/.test(err.message) && /超时或被取消/.test(err.message));
  assert.equal(registry.hasPending('s1'), false);
  assert.equal(f.observedWindows.length, 0);
  assert.equal(f.service.status().enabled, false);
  assert.equal(f.service.status().busy, false);

  // 注册表超时/会话结束（cancelAll 等同超时路径）→ cancelled
  const g = fixture(); cleanup(t, g);
  const job2 = g.service.observe('s1');
  await tick();
  assert.equal(registry.hasPending('s1'), true);
  registry.cancelAll('s1');
  await assert.rejects(job2, err => /超时或被取消/.test(err.message) && /未授权/.test(err.message));
  assert.equal(g.observedWindows.length, 0);
  assert.equal(g.service.status().enabled, false);
  assert.equal(g.service.status().busy, false);
});

test('并发不重复弹卡：等卡期间第二次 observe/grant 被拒，只留一张卡', async t => {
  const f = fixture(); cleanup(t, f);
  const job = f.service.observe('s1');
  await tick();
  assert.equal(cardPushes(f).length, 1);
  await assert.rejects(() => f.service.observe('s1'), /等待|进行/);
  await assert.rejects(() => f.service.grant({ sessionId: 's1' }), /正在进行/);
  assert.equal(cardPushes(f).length, 1);
  assert.equal(registry.list().filter(x => x.toolName === 'computer-grant').length, 1);
  registry.settle('s1', cardPushes(f)[0].data.id, true);
  await job;
  assert.equal(f.service.status().enabled, true);
  // 批准后可以正常再次 observe
  const again = await f.service.observe('s1');
  assert.ok(again.observationId);
});

test('windows 动作：短列表、前台优先、最多 15 个；不需要授权也不弹卡；observe 支持 window', async t => {
  const f = fixture(); cleanup(t, f);
  // 还没有授权：windows 只读窗口元数据，不弹授权卡
  const many = Array.from({ length: 20 }, (_, i) => ({ handle: String(100 + i), pid: 1000 + i, started: 'start', title: 'Win ' + i, process: 'app' + i, ...(i === 7 ? { foreground: true } : {}) }));
  f.setList(many);
  const out = await computerTool(f.service, { action: 'windows' }, { sessionId: 's1' });
  assert.equal(out.isError, undefined);
  const data = JSON.parse(out.text);
  assert.equal(data.total, 20);
  assert.equal(data.windows.length, 15);
  assert.equal(data.omitted, 5);
  assert.equal(data.windows[0].title, 'Win 7');
  assert.equal(data.windows[0].foreground, true);
  assert.equal(data.windows[0].handle, undefined, '工具返回不暴露内部 handle');
  assert.ok(data.windows[0].id);
  assert.match(data.notice, /observe/);
  assert.equal(cardPushes(f).length, 0);
  assert.equal(f.pushes.length, 0);
  // 授权后用 tool 的 observe 传 window（id / 标题均可），返回里带 observation.window
  f.setList([f.winA, f.winB]);
  await f.service.grant({ sessionId: 's1' });
  const list = await f.service.windows();
  const observed = await computerTool(f.service, { action: 'observe', window: list[1].id }, { sessionId: 's1' });
  assert.equal(observed.isError, undefined);
  const parsed = JSON.parse(observed.text);
  assert.equal(parsed.window.title, 'Other');
  assert.equal(parsed.window.handle, '200');
  assert.ok(parsed.observationId);
  // 空列表也给出可读提示（不抛错）
  f.setList([]);
  const empty = JSON.parse((await computerTool(f.service, { action: 'windows' }, { sessionId: 's1' })).text);
  assert.deepEqual(empty.windows, []);
  assert.equal(empty.total, 0);
  assert.match(empty.notice, /没有找到可操作窗口/);
});

test('安全界面仍在原生层被拦；浏览器与终端已放行；DescribeWindow 统一校验 + ASCII-only', () => {
  const ps1 = fs.readFileSync(new URL('../../engine/computer-use/windows-uia.ps1', import.meta.url), 'utf8');
  const blocked = ps1.match(/\$blocked\s*=\s*@\(([^)]*)\)/)?.[1];
  assert.ok(blocked, '原生拒绝名单必须存在');
  for (const name of ['regedit', 'taskmgr', 'credentialui', 'logonui', 'lockapp', 'winlogon', 'services', 'systemsettings', 'control', 'lsass']) {
    assert.ok(blocked.includes(`'${name}'`), `ps1 黑名单缺 ${name}`);
  }
  // 2026-12-15：用户明确要求打通浏览器和终端 —— 它们不再在拒绝名单里。
  for (const name of ['cmd', 'powershell', 'windowsterminal', 'msedge', 'chrome', 'firefox', 'brave', 'opera']) {
    assert.equal(blocked.includes(`'${name}'`), false, `${name} 应已放行（不再在 $blocked 名单中）`);
  }
  assert.ok(ps1.includes("if ($blocked -contains $name) { throw 'Blocked high-risk application' }"));
  // windows 列表、默认前台、观察/动作都走同一个 DescribeWindow/ResolveWindow 校验
  assert.ok(ps1.includes("$request.mode -eq 'foreground'"));
  assert.ok(ps1.includes('$window = DescribeWindow $root'));
  assert.ok(ps1.includes('$root = ResolveWindow $request.window'));
  // 前台被黑名单拦截时原生层抛错（controller 转成清楚的提示）；列表里被拦的窗口不出现
  assert.ok(ps1.includes("if ($blocked -contains $name)"));
  const adapter = fs.readFileSync(new URL('../../engine/computer-use/windows.mjs', import.meta.url), 'utf8');
  assert.ok(adapter.includes("mode:'foreground'"));
  assert.ok(adapter.includes('foreground:'));
  assert.equal([...ps1].filter(ch => ch.charCodeAt(0) > 127).length, 0, 'windows-uia.ps1 必须 ASCII-only（PowerShell 5.1）');
});
