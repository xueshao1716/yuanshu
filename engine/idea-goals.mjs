// 「今日建议」的执行台账。普通读取只投影去重，历史行由显式迁移脚本合并。
import fs from 'node:fs';
import path from 'node:path';
import { atomicWriteJson } from './atomic-io.mjs';

export const GOALS_FILE = path.join('记忆', '运行时', '目标执行.json');
const goalsPath = root => path.join(String(root || '.'), GOALS_FILE);
const goalKey = g => JSON.stringify([g.text, g.steps.map(s => s.text)]);
const hasId = (g, id) => g.id === id || g.aliases?.includes(id);

export function parseGoals(raw) {
  let doc;
  try { doc = JSON.parse(raw.replace(/^\uFEFF/, '')); }
  catch { throw new Error('目标台账格式异常'); } // 不透传可能包含正文的 JSON 解析错误
  const ids = new Set();
  if (!Array.isArray(doc?.items)) throw new Error('目标台账缺少 items');
  for (const g of doc.items) {
    if (typeof g?.text !== 'string' || !g.text.trim() || !Array.isArray(g.steps) ||
        !g.steps.every(s => typeof s?.text === 'string' && Number.isInteger(s.id) && typeof s.done === 'boolean') ||
        new Set(g.steps.map(s => s.id)).size !== g.steps.length ||
        !Array.isArray(g.aliases ?? []) || !Array.isArray(g.sources ?? [])) {
      throw new Error('目标或步骤结构异常');
    }
    for (const id of [g.id, ...(g.aliases ?? [])]) {
      if (!id || typeof id !== 'string' || ids.has(id)) throw new Error('目标 ID 缺失或冲突');
      ids.add(id);
    }
  }
  return doc;
}

function load(root) {
  try { return parseGoals(fs.readFileSync(goalsPath(root), 'utf8')); }
  catch (err) {
    if (err.code === 'ENOENT') return { items: [] };
    throw err;
  }
}

function sourcesOf(g) {
  if (g.sources?.length) return g.sources;
  const { steps, aliases, sources, ...source } = g;
  return [{ ...source, stepIds: steps.map(s => s.id) }];
}

/** 保留首条主 ID 和显示顺序，步骤按位置取完成并集，最早有效时间优先。 */
export function mergeGoals(items) {
  const groups = new Map();
  for (const g of items) {
    const key = goalKey(g);
    const first = groups.get(key);
    if (!first) {
      groups.set(key, structuredClone(g));
      continue;
    }
    first.sources = [...sourcesOf(first), ...sourcesOf(g)];
    first.aliases = [...(first.aliases ?? []), g.id, ...(g.aliases ?? [])];
    g.steps.forEach((s, i) => {
      if (!s.done) return;
      const step = first.steps[i];
      if (!step.done || (Number.isFinite(s.doneAt) &&
          (!Number.isFinite(step.doneAt) || s.doneAt < step.doneAt))) {
        first.steps[i] = { ...step, ...s, id: step.id };
      }
    });
  }
  return [...groups.values()];
}

export function readGoals(wsRoot) {
  try { return mergeGoals(load(wsRoot).items); }
  catch { return []; }
}

export function recordGoal({ wsRoot, text, steps, fromIdea, score, now, addLingXi }) {
  if (!text.trim()) return { ok: false, error: '目标内容不能为空' };
  let doc;
  try { doc = load(wsRoot); }
  catch { return { ok: false, error: '目标台账读取失败，未采纳' }; }
  const goals = mergeGoals(doc.items);
  const candidate = { text, fromIdea, score, createdAt: now,
    steps: steps.map((s, i) => ({ id: i + 1, text: s, done: false })) };
  const key = goalKey(candidate);
  const existing = goals.find(g => goalKey(g) === key);
  if (existing) {
    if (!sourcesOf(existing).some(s => s.fromIdea === fromIdea)) {
      const first = doc.items.find(g => g.id === existing.id);
      first.sources = [...sourcesOf(first), { fromIdea, score, createdAt: now }];
      atomicWriteJson(goalsPath(wsRoot), doc);
    }
    return { ok: true, reused: true, goalId: existing.id };
  }
  const base = 'goal:' + now.toString(36);
  let id = base;
  for (let n = 2; goals.some(g => hasId(g, id)); n++) id = base + ':' + n;
  const lingxi = addLingXi();
  if (lingxi?.error) return { ok: false, error: lingxi.error };
  // 延续最多 50 个目标的窗口，同一目标的旧 ID 不单独占配额。
  if (goals.length >= 50) {
    const keep = new Set(goals.slice(-49).map(goalKey));
    doc.items = doc.items.filter(g => keep.has(goalKey(g)));
  }
  doc.items.push({ id, ...candidate });
  atomicWriteJson(goalsPath(wsRoot), doc);
  return { ok: true, goalId: id, lingxi };
}

export function completeStep({ wsRoot, goalId, stepId, now = Date.now() } = {}) {
  let doc;
  try { doc = load(wsRoot); }
  catch { return { ok: false, error: '目标台账读取失败' }; }
  const g = mergeGoals(doc.items).find(x => hasId(x, goalId));
  if (!g) return { ok: false, error: '没有这个目标' };
  const ids = g.sources?.find(s => s.id === goalId)?.stepIds ?? g.steps.map(s => s.id);
  const i = ids.indexOf(Number(stepId));
  if (!g.steps[i]) return { ok: false, error: '没有这一步' };
  if (!g.steps[i].done) {
    const first = doc.items.find(x => x.id === g.id);
    Object.assign(first.steps[i], { done: true, doneAt: now });
    g.steps[i].done = true;
    atomicWriteJson(goalsPath(wsRoot), doc);
  }
  return { ok: true, left: g.steps.filter(s => !s.done).length };
}
