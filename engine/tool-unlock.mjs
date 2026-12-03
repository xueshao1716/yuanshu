// engine/tool-unlock.mjs —— 被工具档收起的工具，按需取回（2026-11-19）
//
// 背景：为省 token，普通聊天会按脑区「工具」权重收起一批重工具（brain-regions.filterToolsByTier）。
// 收起后模型连它们存在都不知道——用户点名「让 Claude Code 去做」，她只能自己写脚本绕路。
// 这里补一条路：被收起的工具只给一行目录，模型觉得用得上就调 request_tool 点名取回，
// 从下一步起本会话一直带着它。
//
// 边界：只改「看得见」，不改「能不能用」。取回的工具照样过动作审核、沙箱和各自的开关；
// 只能取回这一轮本来就在工具表里、只是被收起的——调用方传进来的受限工具表（值班/唤醒）里没有的，取不回。
export const REQUEST_TOOL_NAME = 'request_tool';
const MAX_SESSIONS = 300;
const TTL_MS = 12 * 3600_000;

export const REQUEST_TOOL = {
  type: 'function',
  function: {
    name: REQUEST_TOOL_NAME,
    description: '取回被收起的工具。系统提示里【收起的工具】列出了名字和用途，MCP 工具按服务、插件工具按插件分组；这一轮要用时先调本工具点名（工具名，或 MCP 服务名/插件名 = 取回整组），下一步它就出现在工具表里（本会话一直保留）。组里工具多、目录没列全时，可以先只填 search 关键词查出具体工具名，再点名取回单个，别整组取。不要为了"以防万一"取回。',
    parameters: {
      type: 'object',
      properties: {
        names: { type: 'array', items: { type: 'string' }, description: '要取回的工具名、MCP 服务名（如 windows-mcp）或插件名，最多 5 个' },
        search: { type: 'string', description: '只查不取：在收起的工具名和说明里按关键词查（空格分隔，不分大小写），返回匹配的工具名和用途' },
        reason: { type: 'string', description: '一句话：这一轮为什么要用它' },
      },
    },
  },
};

// key（会话或 run）→ { offered:Set, unlocked:Set, at }
const state = new Map();

function slot(key) {
  let s = state.get(key);
  if (!s) {
    s = { offered: new Set(), unlocked: new Set(), groups: new Map(), at: Date.now() };
    state.set(key, s);
    if (state.size > MAX_SESSIONS) {
      const cutoff = Date.now() - TTL_MS;
      for (const [k, v] of state) if (v.at < cutoff || state.size > MAX_SESSIONS) state.delete(k);
    }
  }
  s.at = Date.now();
  return s;
}

const nameOf = (t) => t?.function?.name || t?.name || '';
const firstSentence = (d) => String(d || '').split(/[。\n]/)[0].slice(0, 60);
// 2026-12-02：MCP 工具属于哪个服务（mcp-client 的 _mcpServer，或描述前缀 [MCP:服务名]）
export const mcpServerOf = (t) => String(t?._mcpServer || (String(t?.function?.description || t?.description || '').match(/^\[MCP:([^\]]+)\]/) || [])[1] || '').trim();
// 2026-12-03：工具包工具属于哪个插件（toolpack-chat 的 _toolpack，或描述前缀 [插件 名字]）
export const toolpackOf = (t) => String(t?._toolpack || (String(t?.function?.description || t?.description || '').match(/^\[插件 ([^\]]+)\]/) || [])[1] || '').trim();
// 分组：{ key, label }；认不出的返回 null
const groupOf = (t) => {
  const n = nameOf(t);
  if (n.startsWith('mcp_')) { const k = mcpServerOf(t); return k ? { key: k, label: `MCP 服务 ${k}`, strip: 4 } : null; }
  if (n.startsWith('tp_')) { const k = toolpackOf(t); return k ? { key: k, label: `插件 ${k}`, strip: 0 } : null; }
  return null;
};
const MAX_GROUP_SAMPLES = 8;
const MAX_SEARCH_HITS = 15;

/**
 * 组装这一步真正下发的工具表。
 * @param {object[]} all     本轮原始工具表（调用方已按场景限定过）
 * @param {object[]} kept    按工具档过滤后的
 * @param {string}   key     会话 id（没有就用 runId）；为空则不提供取回
 * @returns {{ tools: object[], catalog: string }}
 */
export function composeTools(all, kept, key) {
  if (!Array.isArray(all) || !Array.isArray(kept) || !key) return { tools: kept, catalog: '' };
  const keptNames = new Set(kept.map(nameOf));
  const hidden = all.filter((t) => { const n = nameOf(t); return n && !keptNames.has(n) && n !== REQUEST_TOOL_NAME });
  if (!hidden.length) return { tools: kept, catalog: '' };
  const s = slot(key);
  s.offered = new Set(hidden.map(nameOf));
  s.desc = new Map(hidden.map((t) => [nameOf(t), String(t.function?.description || t.description || '')]));
  s.groups = new Map();
  for (const t of hidden) {
    const g = groupOf(t);
    if (!g) continue;
    if (!s.groups.has(g.key)) s.groups.set(g.key, { label: g.label, strip: g.strip, list: [] });
    s.groups.get(g.key).list.push(nameOf(t));
  }
  const back = hidden.filter((t) => s.unlocked.has(nameOf(t)));
  const still = hidden.filter((t) => !s.unlocked.has(nameOf(t)));
  const tools = [...kept, ...back];
  if (!still.length) return { tools, catalog: '' };
  tools.push(REQUEST_TOOL);
  // MCP 按服务、工具包按插件一行（个数 + 部分工具名），点组名整组取回；认不出组的只报个数
  const named = still.filter((t) => !/^(mcp_|tp_)/.test(nameOf(t)));
  const groupLines = [];
  let grouped = 0;
  for (const g of s.groups.values()) {
    const left = g.list.filter((n) => !s.unlocked.has(n));
    if (!left.length) continue;
    grouped += left.length;
    const sample = left.slice(0, MAX_GROUP_SAMPLES).map((n) => n.slice(g.strip)).join('、');
    groupLines.push(`${g.label}（${left.length} 个）：${sample}${left.length > MAX_GROUP_SAMPLES ? '…' : ''}`);
  }
  const bulk = still.length - named.length - grouped;
  const lines = [...named.map((t) => `${nameOf(t)}：${firstSentence(t.function?.description || t.description)}`), ...groupLines];
  const catalog = `【收起的工具】下面这些这轮没放进工具表，要用就先调 request_tool 点名取回${groupLines.length ? '（写 MCP 服务名或插件名就整组取回；不知道具体名字先用 search 关键词查）' : ''}：\n${lines.join('\n')}${bulk ? `\n（另有 ${bulk} 个 MCP/工具包工具，名字以 mcp_ / tp_ 开头）` : ''}`;
  return { tools, catalog };
}

/** request_tool 执行器。ctx 里带 sessionId / runId（unified-chat 的 executionContext）。 */
export function requestToolExec(args = {}, ctx = {}) {
  const key = String(ctx?.sessionId || ctx?.runId || '');
  if (!key) return { text: '这一轮没有会话，取不回工具', isError: true };
  const s = state.get(key);
  const want = (Array.isArray(args.names) ? args.names : [args.names]).map((n) => String(n || '').trim()).filter(Boolean).slice(0, 5);
  const q = String(args.search || '').trim();
  if (!want.length && q) return searchHidden(s, q);
  if (!want.length) return { text: '请在 names 里写要取回的工具名，或用 search 写关键词先查', isError: true };
  const ok = [], bad = [], shown = [];
  for (const n of want) {
    if (s?.offered.has(n)) { ok.push(n); shown.push(n); continue; }
    // 服务名（不分大小写）→ 整组
    const key = s ? [...s.groups.keys()].find((k) => k.toLowerCase() === n.toLowerCase()) : '';
    const g = key ? s.groups.get(key) : null;
    const list = g ? g.list.filter((x) => s.offered.has(x)) : [];
    if (list.length) { ok.push(...list); shown.push(`${g.label} 的 ${list.length} 个工具`); continue; }
    bad.push(n);
  }
  if (s) { for (const n of ok) s.unlocked.add(n); s.at = Date.now(); }
  if (!ok.length) return { text: `这些不在收起的工具里：${bad.join('、')}。只能取回【收起的工具】列出的工具名、MCP 服务名或插件名`, isError: true };
  return {
    text: `已取回：${shown.join('、')}，下一步就能直接调用（本会话保留）。${bad.length ? `没找到：${bad.join('、')}。` : ''}权限、开关和次数限制不变。`,
    isError: false,
  };
}

// 2026-12-03（参考 OpenAI mcpfs 的本地 /search）：零 token 字面检索收起的工具，只查不取
function searchHidden(s, q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  const pool = s ? [...s.offered].filter((n) => !s.unlocked.has(n)) : [];
  const score = (n) => { const hay = `${n} ${s.desc?.get(n) || ''}`.toLowerCase(); return words.filter((w) => hay.includes(w)).length; };
  const hits = pool.map((n) => [n, score(n)]).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1]);
  if (!hits.length) return { text: `收起的工具里没有匹配「${q}」的。换个关键词，或直接点名【收起的工具】里列出的组名`, isError: false };
  const top = hits.slice(0, MAX_SEARCH_HITS).map(([n]) => `${n}：${firstSentence(String(s.desc?.get(n) || '').replace(/^\[[^\]]+\]\s*/, ''))}`);
  const more = hits.length > MAX_SEARCH_HITS ? `，只列前 ${MAX_SEARCH_HITS}` : '';
  return { text: [`匹配「${q}」的收起工具（${hits.length} 个${more}）：`, ...top, '要用哪个，再调 request_tool 把名字写进 names。'].join('\n'), isError: false };
}

export function unlockedFor(key) { return [...(state.get(String(key || ''))?.unlocked || [])]; }
export function _resetToolUnlock() { state.clear(); }
