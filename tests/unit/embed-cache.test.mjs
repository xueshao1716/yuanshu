import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmbedCache, normalizeQuery } from '../../engine/memory/embed-cache.mjs';
import { recallMemories, initRecallEmbedding } from '../../engine/memory/recall.mjs';

// 2026-12-13：查询向量短时缓存。
// 背景：召回每次都要对 query 调 embedding，实测 0.6–5 秒抖动，压在首字等待里。
// 只缓存 query 向量（记忆会变，结果必须重算）。

test('归一化只做空白与大小写，不改语义', () => {
  assert.equal(normalizeQuery('  帮我   查一下 '), '帮我 查一下');
  assert.equal(normalizeQuery('Hello World'), 'hello world');
  assert.equal(normalizeQuery(null), '');
  // 不做同义词/去词：两个不同句子仍是两个 key
  assert.notEqual(normalizeQuery('查天气'), normalizeQuery('天气'));
});

test('命中后不再需要重新计算（get 返回同一个向量）', () => {
  const cache = createEmbedCache({ ttlMs: 60_000, now: () => 1000 });
  assert.equal(cache.get('m', '查一下'), null);
  cache.set('m', '查一下', [0.1, 0.2]);
  assert.deepEqual(cache.get('m', '查一下'), [0.1, 0.2]);
  assert.equal(cache.get('m', ' 查一下 '), cache.get('m', '查一下'), '空白差异应命中同一条');
});

test('不同模型不共享向量（换模型必须重算）', () => {
  const cache = createEmbedCache({ ttlMs: 60_000, now: () => 0 });
  cache.set('embedding-3', 'q', [1]);
  assert.equal(cache.get('other-model', 'q'), null);
});

test('TTL 过期后失效', () => {
  let t = 0;
  const cache = createEmbedCache({ ttlMs: 1000, now: () => t });
  cache.set('m', 'q', [1, 2]);
  t = 900;
  assert.ok(cache.get('m', 'q'), '未过期应命中');
  t = 1500;
  assert.equal(cache.get('m', 'q'), null, '过期应失效');
  assert.ok(cache.stats().expirations >= 1);
});

test('超过上限按 LRU 淘汰最旧的', () => {
  const cache = createEmbedCache({ ttlMs: 60_000, max: 3, now: () => 0 });
  cache.set('m', 'a', [1]);
  cache.set('m', 'b', [2]);
  cache.set('m', 'c', [3]);
  cache.get('m', 'a');           // 让 a 变成最近使用
  cache.set('m', 'd', [4]);      // 应淘汰 b
  assert.equal(cache.get('m', 'b'), null);
  assert.ok(cache.get('m', 'a'));
  assert.ok(cache.stats().evictions >= 1);
});

test('空向量不入缓存', () => {
  const cache = createEmbedCache({ now: () => 0 });
  assert.equal(cache.set('m', 'q', []), false);
  assert.equal(cache.get('m', 'q'), null);
});

// ── 与召回集成 ──
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function setupMemoryDb() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-embedcache-'));
  return root;
}

test('同一 query 第二次召回命中缓存，不再调用 embedding', async (t) => {
  const root = setupMemoryDb();
  // SQLite 句柄未关时 Windows 会拒绝删除目录；清理失败不算测试失败
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  const { initMemoryDb, addMemory } = await import('../../engine/memory/db.mjs');
  initMemoryDb(root);
  addMemory({ summary: '用户喜欢深色主题', memory_type: 'preference', importance_score: 0.7 });
  addMemory({ summary: '项目在 D 盘', memory_type: 'fact', importance_score: 0.6 });

  let calls = 0;
  const fakeEmbed = async () => { calls += 1; return new Array(8).fill(0.1); };
  // 用 config 参数直接打开向量路径（不依赖磁盘配置），避免污染真实配置
  const config = { enabled: true, weights: { kw: 0.4, vec: 0.4, imp: 0.15, fresh: 0.05 }, vecThreshold: 0.45, embedTimeoutMs: 5000 };
  const r1 = await recallMemories({ query: '我喜欢什么颜色', embed: fakeEmbed, model: 'test-model', config });
  const r2 = await recallMemories({ query: '我喜欢什么颜色', embed: fakeEmbed, model: 'test-model', config });
  assert.equal(calls, 1, `同一 query 只应调一次 embedding，实际 ${calls}`);
  assert.equal(r2.embed.cached, true, '第二次应标记为缓存命中');
  initRecallEmbedding(null);
});
