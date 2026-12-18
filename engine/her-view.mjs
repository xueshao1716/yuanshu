// engine/her-view.mjs —— 「她眼中的你」长期偏好（2.247.0）
//
// 灵魂培养里的结构化长期偏好/印象：每条带来源，可纠正、停用、删除。
//   · 存 WS_ROOT/记忆/她眼中的你.json（原子写）
//   · herViewSection() 每轮注入系统提示：只含启用条目，并写明「本轮明确要求优先」；
//     停用/删除的条目不再注入；旧摘要（关系记忆/纠正记忆/旧对话）里出现同样文字时，
//     loadMemory 也会按 suppressed 列表过滤，不会从旧摘要自动恢复。
//   · 删除会留 tombstone（按归一化文本哈希）；auto 导入（含从旧关注摘要导入）跳过 tombstone 与已存在条目，
//     只有伙伴手动重新添加才允许恢复。
//   · 单次指令优先由注入文案与调用顺序共同保证：偏好段排在本轮消息之前，并明确声明本轮要求优先。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { atomicWriteText } from './atomic-io.mjs';

export const HER_VIEW_REL = path.join('记忆', '她眼中的你.json');
export const HER_VIEW_CATEGORIES = ['称呼', '沟通', '工作习惯', '内容偏好', '雷区', '其他'];
export const HER_VIEW_PRIORITY_NOTICE = '本轮伙伴明确说出的要求/临时调整优先；与本段冲突时按本轮要求执行；停用或删除的条目不要使用，也不要从旧摘要或旧对话里自动恢复。';
const MAX_TEXT = 500, MAX_QUOTE = 300, MAX_CATEGORY = 20;
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
const hashText = s => crypto.createHash('sha1').update(norm(s)).digest('hex').slice(0, 16);
const iso = d => {
  const t = d instanceof Date ? d : new Date(d ?? Date.now());
  return Number.isNaN(t.getTime()) ? new Date().toISOString() : t.toISOString();
};
const newId = () => `hv_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
const fileOf = wsRoot => path.join(String(wsRoot || ''), HER_VIEW_REL);

function load(wsRoot) {
  const file = fileOf(wsRoot);
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { version: 1, items: Array.isArray(raw?.items) ? raw.items : [], tombstones: Array.isArray(raw?.tombstones) ? raw.tombstones : [] };
  } catch (e) {
    if (e?.code === 'ENOENT') return { version: 1, items: [], tombstones: [] };
    throw bad('「她眼中的你」数据读取失败（原文件已保留，未覆盖）', 500);
  }
}
function save(wsRoot, state) {
  const file = fileOf(wsRoot);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  atomicWriteText(file, JSON.stringify(state, null, 2));
}
function cleanCategory(c) {
  const s = clip(c, MAX_CATEGORY);
  return s || '其他';
}
function cleanSource(src, fallbackAt) {
  if (!src) return { type: 'manual', label: '伙伴补充', at: fallbackAt };
  if (typeof src === 'string') return { type: 'manual', label: clip(src, 120) || '伙伴补充', at: fallbackAt };
  const s = src && typeof src === 'object' ? src : {};
  const type = ['manual', 'conversation', 'summary', 'feedback', 'goal'].includes(s.type) ? s.type : 'manual';
  return {
    type,
    ...(s.label ? { label: clip(s.label, 120) } : {}),
    ...(s.quote ? { quote: clip(s.quote, MAX_QUOTE) } : {}),
    ...(s.sessionId ? { sessionId: clip(s.sessionId, 120) } : {}),
    ...(s.sessionName ? { sessionName: clip(s.sessionName, 120) } : {}),
    ...(s.file ? { file: clip(s.file, 200) } : {}),
    at: iso(s.at || fallbackAt),
  };
}
const itemHash = it => hashText(it?.text || '');
const isTombstoned = (state, text) => {
  const h = hashText(text), n = norm(text);
  return (state.tombstones || []).some(t => t && (t.hash === h || (t.text && norm(t.text) === n)));
};
// 停用条目、已删除条目的文本、被纠正掉的旧值：都不应再从旧摘要注入，也不应再被自动导入。
// 但如果伙伴后来把某个旧值作为启用条目重新加上，当前启用的文本不算被压制。
function suppressedSet(state) {
  const active = new Set((state.items || []).filter(it => it && it.enabled !== false).map(it => norm(it.text)));
  const out = new Set();
  const add = t => { const n = norm(t); if (n.length >= 2 && !active.has(n)) out.add(n); };
  for (const it of state.items || []) {
    if (!it) continue;
    if (it.enabled === false) add(it.text);
    for (const c of Array.isArray(it.corrections) ? it.corrections : []) add(c?.from);
  }
  for (const t of state.tombstones || []) add(t?.text);
  return [...out];
}
function isSuppressedByState(state, text) {
  const n = norm(text);
  if (!n) return false;
  for (const s of suppressedSet(state)) {
    if (n === s) return true;
    if (s.length >= 4 && n.includes(s)) return true;
    if (n.length >= 4 && s.includes(n)) return true;
  }
  return false;
}

export function herViewFile(wsRoot) { return fileOf(wsRoot); }

export function readHerView(wsRoot) {
  const state = load(wsRoot);
  return {
    items: state.items.map(x => ({ ...x, source: x.source || null })),
    enabledCount: state.items.filter(x => x.enabled !== false).length,
    disabledCount: state.items.filter(x => x.enabled === false).length,
    deletedCount: (state.tombstones || []).length,
  };
}

/** 停用/删除条目对应的旧文本（用于过滤旧摘要注入，以及阻止自动重新导入）。 */
export function suppressedHerViewTexts(wsRoot) {
  return suppressedSet(load(wsRoot));
}

/** 旧摘要里的一段文字是否命中停用/删除的偏好（命中就不要再注入，也不要从旧摘要恢复）。 */
export function isHerViewSuppressed(wsRoot, text) {
  return isSuppressedByState(load(wsRoot), text);
}

/** 每轮注入的「她眼中的你」段：只含启用条目，并写明本轮明确要求优先。 */
export function herViewSection(wsRoot) {
  const { items } = readHerView(wsRoot);
  const active = items.filter(x => x.enabled !== false && String(x.text || '').trim());
  if (!active.length) return '';
  const lines = active.slice(0, 30).map(it => `- [${it.category || '其他'}] ${it.text}`);
  let body = lines.join('\n');
  if (body.length > 1600) body = body.slice(0, 1600) + '\n…（更多条目请在灵魂培养里查看）';
  return `【她眼中的你·长期偏好】\n以下是伙伴长期确认过的印象与偏好（不是本轮指令）。${HER_VIEW_PRIORITY_NOTICE}\n${body}`;
}

/** 伙伴手动添加（API 用）：显式添加一条；重复文本拒绝，显式重加可解除旧 tombstone。 */
export function addHerViewItem(wsRoot, input = {}, { now = new Date() } = {}) {
  const text = clip(input.text, MAX_TEXT);
  if (text.length < 2) throw bad('偏好内容不能为空（至少 2 个字）');
  const state = load(wsRoot);
  if (state.items.some(it => itemHash(it) === hashText(text))) throw bad('这条印象已经存在，可直接纠正或停用它', 409);
  const at = iso(now);
  const item = {
    id: newId(), text, category: cleanCategory(input.category),
    source: cleanSource(input.source, at), enabled: true,
    createdAt: at, updatedAt: at, correctedAt: '', corrections: [],
  };
  // 手动重新添加是用户明确行为：解除同文本的删除标记
  state.tombstones = (state.tombstones || []).filter(t => !(t && (t.hash === hashText(text) || (t.text && norm(t.text) === norm(text)))));
  state.items.push(item);
  save(wsRoot, state);
  return { ok: true, item };
}

/** 纠正文本/分类，或停用/启用。来源保留原样；纠正文本会记录 correctedAt 与最近 5 次修订。 */
export function updateHerViewItem(wsRoot, id, patch = {}, { now = new Date() } = {}) {
  const state = load(wsRoot);
  const item = state.items.find(x => x && x.id === String(id || '').trim());
  if (!item) throw bad('这条印象不存在', 404);
  const at = iso(now);
  if (patch.text !== undefined) {
    const next = clip(patch.text, MAX_TEXT);
    if (next.length < 2) throw bad('偏好内容不能为空（至少 2 个字）');
    if (norm(next) !== norm(item.text)) {
      if (state.items.some(x => x !== item && itemHash(x) === hashText(next))) throw bad('另一条印象已经是这个内容', 409);
      item.corrections = [...(Array.isArray(item.corrections) ? item.corrections : []), { at, from: item.text, to: next }].slice(-5);
      item.correctedAt = at;
      item.text = next;
    }
  }
  if (patch.category !== undefined) item.category = cleanCategory(patch.category);
  if (patch.enabled !== undefined) item.enabled = patch.enabled === true;
  item.updatedAt = at;
  save(wsRoot, state);
  return { ok: true, item };
}

/** 删除：移除条目并留 tombstone；之后不再注入，也不会从旧摘要自动导入。 */
export function deleteHerViewItem(wsRoot, id, { now = new Date() } = {}) {
  const state = load(wsRoot);
  const idx = state.items.findIndex(x => x && x.id === String(id || '').trim());
  if (idx < 0) throw bad('这条印象不存在', 404);
  const [item] = state.items.splice(idx, 1);
  const h = hashText(item.text);
  if (!(state.tombstones || []).some(t => t && t.hash === h)) state.tombstones = [...(state.tombstones || []), { hash: h, text: item.text, at: iso(now) }];
  save(wsRoot, state);
  return { ok: true, deletedId: item.id };
}

/** 从旧记忆摘要（关系记忆.md / 纠正记忆.md）提取候选：只作为逐步迁移的来源，不改旧文件。 */
export function legacyHerViewCandidates(wsRoot) {
  const out = [];
  try {
    const raw = fs.readFileSync(path.join(String(wsRoot || ''), '记忆', '关系记忆.md'), 'utf8').replace(/\r\n/g, '\n');
    for (const block of raw.split(/^## /m).slice(1)) {
      const lines = block.split('\n');
      const heading = (lines.shift() || '').trim();
      for (const line of lines) {
        const m = line.match(/^\s*[-*]\s+(.+?)\s*$/);
        if (!m) continue;
        let text = m[1].trim(), at = '';
        const dm = text.match(/[（(](\d{4}-\d{2}-\d{2})[）)]\s*$/);
        if (dm) { at = dm[1]; text = text.slice(0, dm.index).trim(); }
        if (text.length < 2) continue;
        out.push({ text, category: heading || '其他', source: { type: 'summary', label: `关系记忆·${heading || '未分类'}`, file: '记忆/关系记忆.md', quote: m[1].slice(0, 300), ...(at ? { at } : {}) } });
      }
    }
  } catch {}
  try {
    const raw = fs.readFileSync(path.join(String(wsRoot || ''), '记忆', '纠正记忆.md'), 'utf8').replace(/\r\n/g, '\n');
    for (const block of raw.split(/^### /m).slice(1)) {
      const lines = block.split('\n');
      const head = (lines.shift() || '').trim();
      let trigger = '', correction = '';
      for (const line of lines) {
        const t = line.match(/^\s*-\s*触发[:：]\s*(.+?)\s*$/);
        if (t) trigger = t[1].trim();
        const c = line.match(/^\s*-\s*纠正[:：]\s*(.+?)\s*$/);
        if (c) correction = c[1].trim();
      }
      if (correction.length < 2) continue;
      const at = (head.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || '';
      out.push({ text: correction, category: '纠正', source: { type: 'summary', label: '纠正记忆', file: '记忆/纠正记忆.md', quote: `触发：${trigger || '（未指明）'}\n纠正：${correction}`.slice(0, 300), ...(at ? { at } : {}) } });
    }
  } catch {}
  return out;
}

/**
 * 自动/批量导入候选：跳过 tombstone、已停用/已存在同文、无效项。
 * 这是「不从旧摘要自动恢复」的技术保证：删除后的文本无法经由自动导入回到列表。
 */
export function importHerViewCandidates(wsRoot, candidates = [], { now = new Date() } = {}) {
  const state = load(wsRoot);
  const existing = new Set(state.items.map(itemHash));
  const skipped = { tombstoned: 0, suppressed: 0, duplicate: 0, invalid: 0 };
  let added = 0;
  const at = iso(now);
  for (const c of Array.isArray(candidates) ? candidates : []) {
    const text = clip(c?.text, MAX_TEXT);
    if (text.length < 2) { skipped.invalid++; continue; }
    const h = hashText(text);
    if (existing.has(h)) { skipped.duplicate++; continue; }
    if (isTombstoned(state, text)) { skipped.tombstoned++; continue; }
    if (isSuppressedByState(state, text)) { skipped.suppressed++; continue; }
    const item = {
      id: newId(), text, category: cleanCategory(c?.category),
      source: cleanSource(c?.source, at), enabled: true,
      createdAt: at, updatedAt: at, correctedAt: '', corrections: [],
    };
    state.items.push(item); existing.add(h); added++;
  }
  if (added) save(wsRoot, state);
  return { ok: true, added, skipped, items: state.items.length };
}

/** 从旧关注摘要（关系记忆/纠正记忆）做一次显式导入；已删除的不会被恢复。 */
export function importLegacyHerView(wsRoot, { now = new Date() } = {}) {
  return importHerViewCandidates(wsRoot, legacyHerViewCandidates(wsRoot), { now });
}
