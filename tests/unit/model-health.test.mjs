import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { summarizeModelHealth, providerHealth, cacheHitRate } from '../../frontend/src/lib/model-health.mjs';

// 2026-12-25：模型池健康与缓存可观测（借鉴 Aieyra With）。
const providers = [
  { provider: 'aieyra', modelItems: [
    { id: 'gpt-6.3-astra', canVerify: true, verification: { ok: true, status: 'ok' } },
    { id: 'gpt-6.2-sol', canVerify: true, verification: { ok: false, status: 'failed', message: '503' } },
    { id: 'gpt-image-2.6-flare', canVerify: false },
    { id: 'claude-like', verification: null },
  ] },
  { provider: 'Aiken', modelItems: [{ id: 'gpt-6', verification: { ok: true } }, { id: 'x' }] },
];

test('summarizeModelHealth：只统计可验证的文本模型；通过/失败/未验证与失败明细', () => {
  const h = summarizeModelHealth(providers);
  assert.equal(h.total, 5); assert.equal(h.ok, 2); assert.equal(h.failed, 1); assert.equal(h.unverified, 2);
  assert.equal(h.failures.length, 1);
  assert.equal(h.failures[0].provider, 'aieyra'); assert.equal(h.failures[0].id, 'gpt-6.2-sol'); assert.equal(h.failures[0].message, '503');
  assert.deepEqual(summarizeModelHealth([]), { total: 0, ok: 0, failed: 0, unverified: 0, failures: [] });
  assert.deepEqual(summarizeModelHealth(null), { total: 0, ok: 0, failed: 0, unverified: 0, failures: [] });
  assert.equal(providerHealth(providers[0]).failed, 1);
});

test('cacheHitRate：cacheRead / input 百分比，0/缺字段按 0', () => {
  assert.equal(cacheHitRate({ input: 1000, cacheRead: 250 }), 25);
  assert.equal(cacheHitRate({ input: 1000, cacheRead: 0 }), 0);
  assert.equal(cacheHitRate({ input: 0, cacheRead: 100 }), 0);
  assert.equal(cacheHitRate(null), 0);
  assert.equal(cacheHitRate({ input: '100', cacheRead: '33' }), 33);
});

test('接线契约：服务商通道显示健康汇总与每通道文本通过/失败/未验证；模型页缓存命中率列', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const channels = read('../../frontend/src/components/models-ui/ModelChannels.tsx');
  for (const s of ['summarizeModelHealth', 'providerHealth', '模型池健康汇总', '文本模型健康', '文本通过', '失败', '未验证', '单独重验']) assert.ok(channels.includes(s), `ModelChannels 缺 ${s}`);
  const hub = read('../../frontend/src/pages/ModelHub.tsx');
  for (const s of ['cacheHitRate', '命中率', 'cacheHitRate(provider)']) assert.ok(hub.includes(s), `ModelHub 缺 ${s}`);
});
