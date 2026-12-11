// engine/sop/projection.mjs —— 节点上下文投影（2026-12-10，零 IO 纯函数）
//
// 要解决的问题：天团老路径把上一阶段**全文**拼进下一阶段提示（stage 的 prior），
// 6 个阶段还能扛；节点一多，上下文线性膨胀，迟早爆窗口。投影只给"这一步真正需要的"：
//   当前节点 instruction + 本步 expects + 合法下一步（含中文 condition）+ 已收集 slots 的摘要
// 其余历史材料不是不给，而是**按优先级裁剪**：先砍最老的参考材料 → 再砍低价值字段 →
// 最后才动高价值字段和指令本身。每次砍都写进 notes，所以"它为什么忘了"是可查的，
// 不是玄学。
//
// 为什么用参考材料的"首尾保留"而不是整段摘要：内部流水线的材料多是"方向/质疑/清单"，
// 开头通常交代结论，结尾常是约束和待办；中间是展开论证，裁掉损失最小。
//
// 本模块零 IO、零时钟、零随机：同样输入永远同样输出，方便在测试里逐字对照。

export const DEFAULT_PROJECTION_BUDGET = 6000;
const MIN_SLOT_CHARS = 400;
const MAX_REF_BUDGET = 2400;
const REF_BUDGET_RATIO = 0.35;
// 这些字段是"业务硬输入"（正文、清单、结论），裁剪顺序上最后才动。
const PROTECTED_SLOT_KEYS = new Set([
  'task', 'goal', 'brief', 'draft', 'content', 'issues', 'verdict', 'result', 'reply',
  'question', '需求', '目标', '草稿', '正文', '问题',
]);

const isStr = (v) => typeof v === 'string';
const textOf = (value) => {
  if (value == null) return '';
  if (isStr(value)) return value;
  try { return JSON.stringify(value); } catch { return String(value); }
};

function normalizeBudget(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_PROJECTION_BUDGET;
}

/** 中间截断：保留头尾，中间标注省略了多少字；结果长度不超过 maxChars */
function middleTruncate(text, maxChars) {
  const cap = Math.max(40, Math.floor(Number(maxChars) || 0));
  if (text.length <= cap) return text;
  let head = Math.max(16, Math.floor(cap * 0.55));
  let tail = Math.max(8, cap - head - 24);
  for (let i = 0; i < 6; i++) {
    const omitted = Math.max(1, text.length - head - tail);
    const marker = `\n…（省略 ${omitted} 字）…\n`;
    const over = head + tail + marker.length - cap;
    if (over <= 0) return text.slice(0, head) + marker + text.slice(text.length - tail);
    // 先收尾、再收头，尽量两边都留一点
    const cutTail = Math.min(tail - 4, over);
    tail -= Math.max(0, cutTail);
    head -= Math.max(0, over - Math.max(0, cutTail));
    head = Math.max(8, head);
    tail = Math.max(4, tail);
  }
  return text.slice(0, cap);
}

/**
 * 把多段参考材料压成一段：保留首尾、中段截断并标注省略字数。
 * @param {string[]|string} priorTexts
 * @param {{ maxChars?: number }} [options]
 * @returns {string}
 */
export function summarizePrior(priorTexts, { maxChars = 2000 } = {}) {
  const list = (Array.isArray(priorTexts) ? priorTexts : [priorTexts])
    .map((t) => (isStr(t) ? t : textOf(t)))
    .filter((t) => t && t.trim());
  if (!list.length) return '';
  return middleTruncate(list.join('\n\n'), maxChars);
}

function normalizeAllowed(allowed) {
  return (Array.isArray(allowed) ? allowed : [])
    .map((a) => {
      const nextId = isStr(a?.nextId) ? a.nextId.trim() : '';
      if (!nextId) return null;
      const item = { nextId, when: isStr(a?.when) ? a.when.trim() : '' };
      if (isStr(a?.label) && a.label.trim()) item.label = a.label.trim();
      if (a?.isDefault === true) item.isDefault = true;
      return item;
    })
    .filter(Boolean);
}

function isProtectedField(key, node) {
  if (PROTECTED_SLOT_KEYS.has(key)) return true;
  const haystack = `${isStr(node?.instruction) ? node.instruction : ''}\n${Array.isArray(node?.expects) ? node.expects.join('\n') : ''}`;
  return key.length >= 2 && haystack.includes(key);
}

function render(nodeId, nodeName, kind, instruction, expects, allowed, known) {
  const head = `[节点] ${nodeId || '（未知）'}${nodeName ? `（${nodeName}）` : ''}${kind ? ` 类型=${kind}` : ''}`;
  const lines = [head, `[本步指令] ${instruction}`];
  if (expects.length) lines.push(`[本步产出] ${expects.join('；')}`);
  const knownLines = Object.entries(known)
    .filter(([, v]) => String(v ?? '').trim())
    .map(([k, v]) => `- ${k === 'prior' ? 'prior（参考材料）' : k}：${v}`);
  lines.push(knownLines.length ? `[已知信息]\n${knownLines.join('\n')}` : '[已知信息]（暂无）');
  const nextLines = allowed.map((a) => `- ${a.nextId}（条件：${a.when || '无'}）${a.isDefault ? ' [默认出口]' : ''}`);
  lines.push(`[合法下一步]（nextId 必须原样取自这里）\n${nextLines.join('\n') || '（无出边，按终点处理）'}`);
  return lines.join('\n');
}

/**
 * 把"当前节点 + 合法出口 + 已收集 slots"投影成一段提示文本。
 *
 * @param {{
 *   node: object, allowed?: Array<{nextId: string, when?: string, label?: string, isDefault?: boolean}>,
 *   slots?: object, budgetChars?: number,
 * }} args
 * @returns {{ nodeId: string, nodeName: string, kind: string, instruction: string, expects: string[],
 *   allowed: Array, known: object, notes: Array<{action: string, field?: string, index?: number, chars: number, omittedChars?: number, reason: string}>,
 *   chars: number, budgetChars: number, text: string }}
 */
export function projectNodeContext({ node, allowed = [], slots = {}, budgetChars = DEFAULT_PROJECTION_BUDGET } = {}) {
  const budget = normalizeBudget(budgetChars);
  const notes = [];
  const nodeId = isStr(node?.id) ? node.id : '';
  const nodeName = isStr(node?.name) ? node.name : '';
  const kind = isStr(node?.kind) ? node.kind : '';
  let instruction = isStr(node?.instruction) ? node.instruction.trim() : '';
  if (!instruction) instruction = `（节点 ${nodeId || '未知'} 没有 instruction，按当前节点名称判断该做什么）`;
  const expects = Array.isArray(node?.expects) ? node.expects.map((x) => String(x).trim()).filter(Boolean) : [];
  const allowedList = normalizeAllowed(allowed);

  const source = slots && typeof slots === 'object' && !Array.isArray(slots) ? { ...slots } : {};
  const refs = Array.isArray(source.prior) ? source.prior.slice() : [];
  delete source.prior;

  const fieldCap = Math.max(MIN_SLOT_CHARS, budget - 600);
  const refBudget = Math.max(200, Math.min(MAX_REF_BUDGET, Math.floor(budget * REF_BUDGET_RATIO)));

  const known = {};
  let keptRefs = refs;
  const noteSummary = (field, beforeText, afterText) => {
    const before = String(beforeText ?? '').length;
    const after = String(afterText ?? '').length;
    if (after >= before) return;
    notes.push({
      action: 'summarize', field, chars: before - after, omittedChars: before - after,
      reason: '材料超出该字段分配额度，先压成首尾摘要（保留开头结论与结尾约束）',
    });
  };

  if (keptRefs.length) {
    const raw = keptRefs.map(textOf).join('\n\n');
    known.prior = summarizePrior(keptRefs, { maxChars: refBudget });
    noteSummary('prior', raw, known.prior);
  }
  for (const [key, value] of Object.entries(source)) {
    const raw = textOf(value);
    if (!raw.trim()) continue;
    const text = middleTruncate(raw, fieldCap);
    known[key] = text;
    noteSummary(key, raw, text);
  }

  const lowKeys = Object.keys(known).filter((k) => k !== 'prior' && !isProtectedField(k, node))
    .sort((a, b) => known[b].length - known[a].length);
  const protectedKeys = Object.keys(known).filter((k) => k !== 'prior' && isProtectedField(k, node))
    .sort((a, b) => known[b].length - known[a].length);

  const renderNow = () => render(nodeId, nodeName, kind, instruction, expects, allowedList, known);
  let text = renderNow();
  let guard = 0;
  while (text.length > budget && guard++ < 500) {
    if (keptRefs.length) {
      const index = refs.length - keptRefs.length;
      const chars = textOf(keptRefs[0]).length;
      keptRefs = keptRefs.slice(1);
      notes.push({
        action: 'drop_reference', field: 'prior', index, chars,
        reason: '超预算：先砍最老的参考材料（越老越可能已被后续阶段吸收）',
      });
      if (keptRefs.length) known.prior = summarizePrior(keptRefs, { maxChars: refBudget });
      else delete known.prior;
      text = renderNow();
      continue;
    }
    if (lowKeys.length) {
      const key = lowKeys.shift();
      const chars = String(known[key] ?? '').length;
      delete known[key];
      notes.push({ action: 'drop_slot', field: key, chars, reason: '参考材料已砍完，先让低价值字段让位' });
      text = renderNow();
      continue;
    }
    if (protectedKeys.length) {
      const key = protectedKeys[0];
      const before = String(known[key] ?? '');
      if (before.length > 30) {
        const after = middleTruncate(before, Math.max(20, Math.floor(before.length * 0.6)));
        if (after.length < before.length) {
          known[key] = after;
          notes.push({
            action: 'truncate_field', field: key, chars: before.length - after.length,
            reason: '预算仍不够：高价值字段只能保留首尾',
          });
          text = renderNow();
          continue;
        }
      }
      // 已经压不动了（≤30 字）：这一字段再也挤不出空间，换下一个，别在同一处打转。
      protectedKeys.shift();
      continue;
    }
    if (instruction.length > 40) {
      const before = instruction.length;
      instruction = middleTruncate(instruction, Math.max(20, Math.floor(before * 0.6)));
      notes.push({
        action: 'truncate_instruction', chars: before - instruction.length,
        reason: '最后的裁剪：指令本身超出预算，保留开头（动作要求）与结尾（约束）',
      });
      text = renderNow();
      continue;
    }
    const over = text.length - budget;
    text = text.slice(0, Math.max(0, budget));
    notes.push({
      action: 'clamp', chars: over,
      reason: '关键信息（指令/合法出口）本身就超预算，只能按预算硬截断；请调大 budgetChars',
    });
    break;
  }

  return {
    nodeId, nodeName, kind, instruction, expects, allowed: allowedList, known, notes,
    chars: text.length, budgetChars: budget, text,
  };
}

/** 把投影结果还原成提示文本（projectNodeContext 已算好 text，这里供调用方显式渲染/测试） */
export function renderProjection(projection) {
  const p = projection && typeof projection === 'object' ? projection : {};
  return render(
    isStr(p.nodeId) ? p.nodeId : '',
    isStr(p.nodeName) ? p.nodeName : '',
    isStr(p.kind) ? p.kind : '',
    isStr(p.instruction) ? p.instruction : '',
    Array.isArray(p.expects) ? p.expects : [],
    Array.isArray(p.allowed) ? p.allowed : [],
    p.known && typeof p.known === 'object' ? p.known : {},
  );
}
