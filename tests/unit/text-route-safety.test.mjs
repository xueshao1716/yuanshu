import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../../engine/model/router.mjs';

const video = { provider: 'agnes', id: 'agnes-video-2.5-flash' };
const text = { provider: 'other', id: 'local-chat' };
function setup(models, primary = video) {
  r.resetModelHealth();
  r.initModelRouter({ getModelList: () => models, getDefaultModel: () => primary, configModel: r.modelKey(primary) });
}
test('显式默认与关闭智能路由都不能让视频跑文本', t => {
  setup([video, text]);
  const old = process.env.PI_AUTO_ROUTE;
  t.after(() => { if (old == null) delete process.env.PI_AUTO_ROUTE; else process.env.PI_AUTO_ROUTE = old; });
  assert.equal(r.routeForAuto('你好').model, text);
  process.env.PI_AUTO_ROUTE = '0';
  assert.equal(r.routeForAuto('你好', 'off', { forceAuto: true }).model, text);
});
test('没有可用文本候选时明确返回空决策', () => {
  setup([video]);
  assert.equal(r.routeForAuto('你好', 'empty', { forceAuto: true }).model, null);
});
test('会话沿用也检查媒体、停用和能力元数据', () => {
  for (const m of [video, {...text, mediaOnly:true}, {...text, enabled:false}, {...text, capabilities:{chat:false}}, {...text, capabilities:['video']}, {...text,id:'whisper-1'}]) {
    setup([m]);
    r.markSticky('reuse', m);
    assert.equal(r.routeSticky('reuse'), null);
    assert.equal(r.isTextCapableModel(m), false);
  }
});
test('402 冷却期间改走健康文本模型，耗尽时不再撞回原通道', () => {
  setup([video, text, {provider:'alt',id:'alt-chat'}], text);
  r.markModelBlocked(text, {reason:'HTTP 402'});
  assert.equal(r.pickFallbackDefault()?.id, 'alt-chat');
  setup([text], text);
  r.markModelBlocked(text, {reason:'HTTP 402'});
  assert.equal(r.routeForAuto('hi').model, null);
});
test('候选链跳过同名媒体和已尝试模型', () => {
  const first = {provider:'sensenova',id:'image-flash-lite'};
  const second = {provider:'sensenova',id:'text-flash-lite'};
  const last = {provider:'nvidia',id:'llama-3.1-8b'};
  setup([first, second, last, text], text);
  assert.equal(r.flashCandidate(), second);
  assert.equal(r.pickFallbackExcluding(text, [second, text]), last);
});
test('启动时忽略媒体默认值，但保留合法文本默认值', () => {
  assert.equal(r.selectTextDefault?.([video, text], r.modelKey(video)), text);
  assert.equal(r.selectTextDefault([video, text], r.modelKey(text)), text);
  assert.equal(r.selectTextDefault([video]), undefined);
});
test('指定候选耗尽后不会擅自启用清单内其他付费模型', () => {
  setup([text, {provider:'deepseek',id:'deepseek-chat'}], text);
  assert.equal(r.pickFallbackExcluding(text, [text]), null);
});
