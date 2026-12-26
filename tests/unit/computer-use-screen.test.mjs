import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createComputerUse } from '../../engine/computer-use/controller.mjs';
import { COMPUTER_TOOL_SCHEMA, COMPUTER_DESCRIPTION, computerTool, createPiComputerTool } from '../../engine/computer-use/tools.mjs';
import { normalizeKeyCombo } from '../../engine/computer-use/coordinates.mjs';
import { explicitToolMedia, gateIncomingMedia } from '../../engine/media/embed.mjs';
import registry from '../../engine/tools/confirm-registry.mjs';
import { approveStep } from '../helpers/approve-computer-step.mjs';

const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  let now = 1000;
  const calls = [], screenCalls = [], pushes = [];
  const wsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-cu-screen-'));
  const window = { handle: '100', pid: 10, started: 'start', title: 'Canvas', process: 'paint' };
  const other = { handle: '200', pid: 20, started: 'start', title: 'Other', process: 'paint' };
  const png = Buffer.from(PNG_B64, 'base64');
  const adapter = {
    supported: true,
    windows: async () => [window, other],
    foreground: async () => window,
    observe: async w => ({ window: w || window, elements: [{ id: '1.2', name: 'Body', type: 'Edit', value: 'before', actions: ['type', 'click'] }] }),
    screen: async (w, opts) => {
      screenCalls.push({ window: w, outPath: opts.outPath });
      fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });
      fs.writeFileSync(opts.outPath, png);
      return { width: 800, height: 600, bounds: { x: 100, y: 50, width: 800, height: 600 } };
    },
    act: async args => { calls.push(args); return { ok: true }; },
  };
  const service = createComputerUse({ adapter, registry, now: () => now, wsRoot, sessionExists: s => s === 's1' || s === 's2', log: () => {},
    push: (sid, type, data) => pushes.push({ sid, type, data }) });
  return { service, adapter, calls, screenCalls, pushes, window, other, wsRoot, advance: () => { now += 7300000; } };
}
async function grantAndObserve(f, { mode = 'screen', ...opts } = {}) {
  await f.service.grant({ sessionId: 's1', ...opts });
  return mode === 'screen' ? f.service.observe('s1', { mode: 'screen' }) : f.service.observe('s1');
}
function cleanup(t, f) {
  t.after(() => { try { f.service.stop(); } catch {} try { registry.cancelAll('s1'); registry.cancelAll('s2'); } catch {} try { fs.rmSync(f.wsRoot, { recursive: true, force: true }); } catch {} });
}
const pendingForS1 = () => registry.list().find(x => x.toolName === 'computer-use' && x.sessionId === 's1');
const grantCards = f => f.pushes.filter(p => p.type === 'confirm' && p.data?.toolName === 'computer-grant');

test('tree 模式保持默认：不带 mode 仍读控件树、不触发截图，elementId 点击回归不变', async t => {
  const f = fixture(); cleanup(t, f);
  const seen = await grantAndObserve(f, { mode: 'tree' });
  assert.equal(seen.mode, 'tree');
  assert.equal(seen.elements[0].id, '1.2');
  assert.equal(f.screenCalls.length, 0);
  assert.equal(f.service.status().grant.coordinates, false);
  const job = f.service.act('s1', { action: 'click', observationId: seen.observationId, elementId: '1.2' });
  await tick();
  assert.equal(f.calls.length, 0);
  const p = pendingForS1();
  assert.ok(p);
  assert.equal(p.toolName, 'computer-use');
  registry.settle('s1', p.id, true);
  await job;
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].target.id, '1.2');
  assert.equal(f.calls[0].coordinate, undefined);
});

test('screen observe 只截授权窗口并返回 PNG 宽高/路径/媒体', async t => {
  const f = fixture(); cleanup(t, f);
  // 未授权：先弹 computer-grant 卡（拒绝则不截图、不建授权）
  const firstJob = f.service.observe('s1', { mode: 'screen' });
  await tick();
  const card = grantCards(f)[0];
  assert.ok(card);
  assert.equal(f.screenCalls.length, 0);
  registry.settle('s1', card.data.id, false);
  await assert.rejects(firstJob, /未授权/);
  assert.equal(f.screenCalls.length, 0);
  const seen = await grantAndObserve(f);
  assert.equal(seen.mode, 'screen');
  assert.equal(f.screenCalls.length, 1);
  assert.equal(f.screenCalls[0].window.handle, '100');
  const rel = path.relative(f.wsRoot, f.screenCalls[0].outPath).replace(/\\/g, '/');
  assert.match(rel, /^生成物\/桌面截图\/desktop-.*\.png$/);
  assert.equal(seen.image.file, rel);
  assert.equal(seen.image.width, 800);
  assert.equal(seen.image.height, 600);
  assert.equal(seen.width, 800);
  assert.equal(seen.height, 600);
  assert.deepEqual(seen.bounds, { x: 100, y: 50, width: 800, height: 600 });
  assert.equal(seen.media.type, 'image');
  assert.ok(seen.media.url.startsWith('/api/ws/file?path='));
  assert.match(seen.image.markdown, /^!\[桌面截图\]\(\/api\/ws\/file\?path=/);
  const bytes = fs.readFileSync(path.join(f.wsRoot, rel));
  assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  await assert.rejects(() => f.service.observe('nosuch', { mode: 'screen' }), /请选择有效会话/);
  await assert.rejects(() => f.service.observe('s1', { mode: 'fullscreen' }), /mode/);
  assert.equal(f.screenCalls.length, 1);
  // 工具层：给用户看的 media 与给 pi 通道用的 imagePath 分开；JSON 正文里不重复 media。
  const out = await computerTool(f.service, { action: 'observe', mode: 'screen' }, { sessionId: 's1' });
  assert.equal(out.isError, undefined);
  assert.equal(out.media.type, 'image');
  assert.equal(out.imagePath, f.screenCalls[1].outPath);
  const parsed = JSON.parse(out.text);
  assert.equal(parsed.mode, 'screen');
  assert.equal(parsed.image.width, 800);
  assert.equal(parsed.media, undefined);
  assert.ok(!out.text.includes('base64'));
  // 前端展示路径：unified-chat 的 onToolEnd 用 explicitToolMedia 取 out.media；本地 /api/ws/file 直接放行。
  const media = explicitToolMedia(out, { id: 'call-1', name: 'computer_use' });
  assert.equal(media.source, 'tool');
  assert.equal(media.type, 'image');
  const gated = await gateIncomingMedia(media);
  assert.equal(gated.unlocalized, false);
  assert.equal(gated.media.type, 'image');
  assert.equal(gated.media.url, out.media.url);
});

test('screen 截的是 observe 指定的窗口；不指定则用前台窗口（不再由 grant 绑窗口）', async t => {
  const f = fixture(); cleanup(t, f);
  await f.service.grant({ sessionId: 's1' });
  const byTitle = await f.service.observe('s1', { mode: 'screen', window: 'Other' });
  assert.equal(byTitle.window.handle, '200');
  assert.equal(f.screenCalls.length, 1);
  assert.equal(f.screenCalls[0].window.handle, '200');
  const byId = await f.service.observe('s1', { mode: 'screen', window: 'Canvas' });
  assert.equal(byId.window.handle, '100');
  assert.equal(f.screenCalls.length, 2);
  assert.equal(f.screenCalls[1].window.handle, '100');
  // 省略 window → 当前前台窗口（注入前台为 Other）
  f.adapter.foreground = async () => f.other;
  const byForeground = await f.service.observe('s1', { mode: 'screen' });
  assert.equal(byForeground.window.handle, '200');
  assert.equal(f.screenCalls.length, 3);
  assert.equal(f.screenCalls[2].window.handle, '200');
  // 观察目标换了，授权本身还是会话级、没有窗口
  const st = f.service.status();
  assert.equal(st.enabled, true);
  assert.equal(st.grant.sessionId, 's1');
  assert.equal('window' in st.grant, false);
});

test('未授权坐标时 click{x,y}/move/drag/type/key 全部被拒，并说明怎么开', async t => {
  const f = fixture(); cleanup(t, f);
  const seen = await grantAndObserve(f);
  const cases = [
    { action: 'click', observationId: seen.observationId, x: 10, y: 20 },
    { action: 'move', observationId: seen.observationId, x: 10, y: 20 },
    { action: 'drag', observationId: seen.observationId, x1: 10, y1: 10, x2: 20, y2: 20 },
    { action: 'type', observationId: seen.observationId, text: 'hi' },
    { action: 'key', observationId: seen.observationId, keys: 'ctrl+s' },
  ];
  for (const args of cases) {
    await assert.rejects(() => f.service.act('s1', args), err => {
      assert.match(err.message, /允许坐标操作/);
      assert.match(err.message, /授权中心/);
      assert.match(err.message, /默认关闭/);
      return true;
    });
  }
  assert.equal(f.calls.length, 0);
  assert.equal(registry.hasPending('s1'), false);
  assert.equal(grantCards(f).length, 0, '已授权但未开坐标：只报错，不弹授权卡');
  const out = await computerTool(f.service, { action: 'click', observationId: seen.observationId, x: 10, y: 20 }, { sessionId: 's1' });
  assert.equal(out.isError, true);
  assert.match(out.text, /允许坐标操作/);
});

test('授权坐标后 click 逐步确认，trust 仍确认未知坐标；每次坐标操作都写审计日志', async t => {
  const f = fixture(); cleanup(t, f);
  const seen = await grantAndObserve(f, { coordinates: true });
  assert.equal(f.service.status().grant.coordinates, true);
  const job = f.service.act('s1', { action: 'click', observationId: seen.observationId, x: 123, y: 45 });
  await tick();
  assert.equal(f.calls.length, 0);
  const p = pendingForS1();
  assert.ok(p);
  assert.match(p.reason, /截图坐标/);
  assert.match(p.reason, /\(123, 45\)/);
  registry.settle('s1', p.id, true);
  await job;
  assert.equal(f.calls.length, 1);
  const call = f.calls[0];
  assert.equal(call.coordinate, true);
  assert.equal(call.action, 'click');
  assert.equal(call.x, 123);
  assert.equal(call.y, 45);
  assert.deepEqual(call.bounds, { x: 100, y: 50, width: 800, height: 600 });
  assert.equal(call.target, undefined);
  const auditFile = path.join(f.wsRoot, '记忆', '运行时', '电脑坐标操作.jsonl');
  const rows = fs.readFileSync(auditFile, 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].phase, 'dispatch');
  assert.equal(rows[0].approval, 'step');
  assert.equal(rows[0].action, 'click');
  assert.equal(rows[0].x, 123);
  assert.equal(rows[0].y, 45);
  assert.equal(rows[1].phase, 'result');
  assert.equal(rows[1].ok, true);

  const g = fixture(); cleanup(t, g);
  const seen2 = await grantAndObserve(g, { coordinates: true, trust: true });
  await approveStep(g.service.act('s1', { action: 'click', observationId: seen2.observationId, x: 1, y: 2 }));
  assert.equal(g.calls.length, 1);
  assert.equal(registry.list().filter(x => x.toolName === 'computer-use').length, 0);
  const rows2 = fs.readFileSync(path.join(g.wsRoot, '记忆', '运行时', '电脑坐标操作.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows2[0].approval, 'step');
});

test('坐标 type/key 同样先确认；trust 时仍需确认；审计不记输入正文', async t => {
  const f = fixture(); cleanup(t, f);
  const seen = await grantAndObserve(f, { coordinates: true });
  const typeJob = f.service.act('s1', { action: 'type', observationId: seen.observationId, text: '你好, world' });
  await tick();
  let p = pendingForS1();
  assert.ok(p);
  assert.match(p.reason, /输入文字/);
  assert.match(p.reason, /你好, world/);
  registry.settle('s1', p.id, true);
  await typeJob;
  assert.equal(f.calls[0].coordinate, true);
  assert.equal(f.calls[0].action, 'type');
  assert.equal(f.calls[0].text, '你好, world');
  const seen2 = await f.service.observe('s1', { mode: 'screen' });
  const keyJob = f.service.act('s1', { action: 'key', observationId: seen2.observationId, keys: 'Ctrl+S' });
  await tick();
  p = pendingForS1();
  assert.ok(p);
  assert.match(p.reason, /按键：ctrl\+s/);
  registry.settle('s1', p.id, true);
  await keyJob;
  assert.equal(f.calls[1].coordinate, true);
  assert.equal(f.calls[1].action, 'key');
  assert.equal(f.calls[1].keys, 'ctrl+s');
  const audit = fs.readFileSync(path.join(f.wsRoot, '记忆', '运行时', '电脑坐标操作.jsonl'), 'utf8');
  assert.ok(!audit.includes('你好'));
  assert.match(audit, /"textLength":9/);

  const g = fixture(); cleanup(t, g);
  const s1 = await grantAndObserve(g, { coordinates: true, trust: true });
  await approveStep(g.service.act('s1', { action: 'key', observationId: s1.observationId, keys: 'enter' }));
  const s2 = await g.service.observe('s1', { mode: 'screen' });
  await approveStep(g.service.act('s1', { action: 'type', observationId: s2.observationId, text: 'ok' }));
  assert.equal(g.calls.length, 2);
  assert.equal(g.calls[0].action, 'key');
  assert.equal(g.calls[0].keys, 'enter');
  assert.equal(g.calls[1].action, 'type');
  assert.equal(registry.list().filter(x => x.toolName === 'computer-use').length, 0);
});

test('坐标越界/非法按键/观察模式不匹配都在确认前拒绝，不触达原生层', async t => {
  const f = fixture(); cleanup(t, f);
  const treeSeen = await grantAndObserve(f, { mode: 'tree', coordinates: true });
  await assert.rejects(() => f.service.act('s1', { action: 'click', observationId: treeSeen.observationId, x: 10, y: 10 }), /mode:"screen"/);
  const seen = await f.service.observe('s1', { mode: 'screen' });
  const bad = [
    { action: 'click', observationId: seen.observationId, x: 800, y: 10 },
    { action: 'click', observationId: seen.observationId, x: 10, y: -1 },
    { action: 'click', observationId: seen.observationId, x: 1.5, y: 10 },
    { action: 'click', observationId: seen.observationId, elementId: '1.2', x: 10, y: 10 },
    { action: 'move', observationId: seen.observationId, x: 10 },
    { action: 'drag', observationId: seen.observationId, x1: 10, y1: 10, x2: 900, y2: 10 },
    { action: 'key', observationId: seen.observationId, keys: 'win+r' },
    { action: 'key', observationId: seen.observationId, keys: 'ctrl+alt+shift+s+e' },
    { action: 'key', observationId: seen.observationId, keys: 'ctrl+;' },
    { action: 'type', observationId: seen.observationId, text: '' },
    { action: 'type', observationId: seen.observationId, text: 'x'.repeat(2001) },
    { action: 'type', observationId: seen.observationId, text: 'bad\u0001' },
  ];
  for (const args of bad) {
    await assert.rejects(() => f.service.act('s1', args), /坐标|按键|键|文字|输入|screen/i);
  }
  assert.equal(f.calls.length, 0);
  assert.equal(registry.hasPending('s1'), false);
  assert.equal(normalizeKeyCombo('Shift+Ctrl+S'), 'ctrl+shift+s');
  assert.equal(normalizeKeyCombo('return'), 'enter');
  assert.equal(normalizeKeyCombo('f12'), 'f12');
});

test('坐标 move/drag 也走逐步确认，并通过归一化坐标', async t => {
  const f = fixture(); cleanup(t, f);
  const seen = await grantAndObserve(f, { coordinates: true });
  const moveJob = f.service.act('s1', { action: 'move', observationId: seen.observationId, x: 5, y: 6 });
  await tick();
  let p = pendingForS1();
  assert.ok(p);
  assert.match(p.reason, /移动鼠标到：\(5, 6\)/);
  registry.settle('s1', p.id, true);
  await moveJob;
  assert.equal(f.calls[0].coordinate, true);
  assert.equal(f.calls[0].action, 'move');
  assert.equal(f.calls[0].x, 5);
  assert.equal(f.calls[0].y, 6);
  const seen2 = await f.service.observe('s1', { mode: 'screen' });
  const dragJob = f.service.act('s1', { action: 'drag', observationId: seen2.observationId, x1: 1, y1: 2, x2: 3, y2: 4 });
  await tick();
  p = pendingForS1();
  assert.ok(p);
  assert.match(p.reason, /拖动：\(1, 2\) → \(3, 4\)/);
  registry.settle('s1', p.id, true);
  await dragJob;
  assert.equal(f.calls[1].coordinate, true);
  assert.equal(f.calls[1].action, 'drag');
  assert.equal(f.calls[1].x1, 1);
  assert.equal(f.calls[1].y1, 2);
  assert.equal(f.calls[1].x2, 3);
  assert.equal(f.calls[1].y2, 4);
});

test('双通道 schema 都有新参数，parallel 为 false，描述写清两种模式', async t => {
  assert.equal(COMPUTER_TOOL_SCHEMA.parallel, false);
  const params = COMPUTER_TOOL_SCHEMA.function.parameters;
  for (const k of ['mode', 'window', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'keys']) assert.ok(params.properties[k], k);
  for (const a of ['windows', 'move', 'drag', 'key']) assert.ok(params.properties.action.enum.includes(a), a);
  assert.equal(params.additionalProperties, false);
  for (const word of ['会话级', 'windows', '前台', 'tree', 'screen', '允许坐标操作', '画布', '默认关闭', '默认 "tree"', '每步']) assert.ok(COMPUTER_DESCRIPTION.includes(word), word);
  const Type = {
    record: null,
    Object(o) { this.record = o; return { kind: 'object', properties: o }; },
    Union(xs) { return { kind: 'union', values: xs }; },
    Literal(x) { return { kind: 'literal', value: x }; },
    Optional(x) { return { kind: 'optional', inner: x }; },
    String() { return { kind: 'string' }; },
    Number() { return { kind: 'number' }; },
  };
  const calls = [], listCalls = [];
  const service = {
    observe: async (sid, opts) => { calls.push({ sid, opts }); return { mode: 'screen', observationId: 'o1', window: { title: 'T' } }; },
    windows: async () => { listCalls.push(1); return [{ id: 'w12345678', title: 'T', process: 'paint', foreground: true, handle: '1' }]; },
  };
  const tool = createPiComputerTool(Type, service, () => 'trusted');
  assert.equal(tool.parallel, false);
  const props = tool.parameters.properties;
  for (const k of ['mode', 'window', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'keys']) assert.ok(props[k], `pi schema ${k}`);
  for (const a of ['windows', 'move', 'drag', 'key']) assert.ok(props.action.values.some(v => v.value === a), `pi action ${a}`);
  const res = await tool.execute('call', { action: 'observe', mode: 'screen', window: 'w12345678' });
  assert.equal(res.isError, false);
  assert.equal(calls[0].sid, 'trusted');
  assert.equal(calls[0].opts.mode, 'screen');
  assert.equal(calls[0].opts.window, 'w12345678', 'observe 的 window 参数要走工具通道传给控制器');
  assert.equal(res.content[0].type, 'text');
  // pi 通道的 windows 动作同样可用，且返回短列表
  const listRes = await tool.execute('call', { action: 'windows' });
  assert.equal(listRes.isError, false);
  const listData = JSON.parse(listRes.content[0].text);
  assert.equal(listData.windows[0].id, 'w12345678');
  assert.equal(listData.windows[0].foreground, true);
  assert.equal(listCalls.length, 1);

  const f = fixture(); cleanup(t, f);
  await grantAndObserve(f);
  const piCalls = [];
  const piTool = createPiComputerTool(Type, () => f.service, () => 's1');
  const shot = await piTool.execute('call', { action: 'observe', mode: 'screen' });
  const image = shot.content.find(c => c.type === 'image');
  assert.ok(image, 'pi 通道应把截图作为 ImageContent 附给模型');
  assert.equal(image.mimeType, 'image/png');
  assert.equal(image.data, fs.readFileSync(f.screenCalls[1].outPath).toString('base64'));
});

test('静态断言：默认仍是 tree、坐标能力默认关闭、未显式勾选不生效', async t => {
  const f = fixture(); cleanup(t, f);
  assert.equal(f.service.status().enabled, false);
  const st = await f.service.grant({ sessionId: 's1' });
  assert.equal(st.grant.coordinates, false);
  assert.equal(st.grant.trust, false);
  const seen = await f.service.observe('s1');
  assert.equal(seen.mode, 'tree');
  const g = fixture(); cleanup(t, g);
  const st2 = await g.service.grant({ sessionId: 's1', coordinates: 'yes' });
  assert.equal(st2.grant.coordinates, false, '只有严格 true 才开启坐标能力');
  const controller = fs.readFileSync(new URL('../../engine/computer-use/controller.mjs', import.meta.url), 'utf8');
  assert.match(controller, /coordinates = false/);
  assert.match(controller, /\? 'tree' :/);
  assert.match(controller, /coordinates:active\.coordinates===true/);
  assert.match(controller, /trust:false, coordinates:true/, '聊天弹卡批准的安全默认：保留逐步确认、包含坐标');
  assert.match(controller, /toolName:\s*'computer-grant'/);
  assert.match(controller, /trust:trust===true, coordinates:coordinates===true/);
  assert.ok(!/coordinates\s*=\s*true/.test(controller));
  const tools = fs.readFileSync(new URL('../../engine/computer-use/tools.mjs', import.meta.url), 'utf8');
  assert.match(tools, /mode:\{type:'string',enum:\['tree','screen'\]/);
  assert.match(tools, /mode:Type\.Optional\(Type\.Union\(\['tree','screen'\]/);
  assert.match(tools, /window:\{type:'string'/);
  assert.match(tools, /window:Type\.Optional\(Type\.String\(\)\)/);
  assert.match(tools, /action:\{type:'string',enum:\['windows','observe'/);
  assert.match(tools, /action:Type\.Union\(\['windows','observe'/);
});
