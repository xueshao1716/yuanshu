// engine/memory/embed-cache.mjs —— 查询向量的短时缓存（2026-12-13）
//
// 为什么要有：召回每次都要对 query 调一次 embedding，实测 GLM embedding-3 单次 0.6–5 秒且抖动大。
// 这是**请求路径**上的延迟，直接压在首字等待里。而同一句话/同一类短句在几分钟内重复召回很常见
// （用户追问、面板刷新、debug 对照都会重复查）。
//
// 设计：
//   · 只缓存 query 向量，不缓存结果——记忆本身在变，结果必须重算。
//   · key = 模型名 + 归一化后的 query（去首尾空白、连续空白压成一个、转小写）。
//     归一化是为了让"帮我 查一下" 和 "帮我查一下"命中同一条，但**不改语义**（不做同义词/去词）。
//   · TTL 默认 5 分钟、上限 200 条（LRU 淘汰）；命中的向量直接复用，不再发网络请求。
//   · 线性数组实现的 LRU 足够：200 条、每轮几次访问，比引入依赖更稳。

const DEFAULT_TTL_MS = 5 * 60_000;
const DEFAULT_MAX = 200;

/** 归一化 query：只做空白与大小写，不做任何语义改写（避免"看起来命中但语义不同"）。 */
export function normalizeQuery(query) {
  return String(query ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function createEmbedCache({ ttlMs = DEFAULT_TTL_MS, max = DEFAULT_MAX, now = () => Date.now() } = {}) {
  const store = new Map(); // key -> { vec, at }
  const stats = { hits: 0, misses: 0, evictions: 0, expirations: 0 };

  const keyOf = (model, query) => `${String(model || "")}::${normalizeQuery(query)}`;

  function get(model, query) {
    const key = keyOf(model, query);
    const hit = store.get(key);
    if (!hit) { stats.misses += 1; return null; }
    if (now() - hit.at > ttlMs) {
      store.delete(key);
      stats.expirations += 1;
      stats.misses += 1;
      return null;
    }
    // LRU：命中后移到队尾
    store.delete(key);
    store.set(key, hit);
    stats.hits += 1;
    return hit.vec;
  }

  function set(model, query, vec) {
    if (!Array.isArray(vec) || !vec.length) return false;
    const key = keyOf(model, query);
    store.delete(key);
    store.set(key, { vec, at: now() });
    while (store.size > max) {
      const oldest = store.keys().next().value;
      store.delete(oldest);
      stats.evictions += 1;
    }
    return true;
  }

  return {
    get,
    set,
    keyOf,
    stats: () => ({ ...stats, size: store.size, ttlMs, max }),
    clear: () => { store.clear(); },
  };
}

// 进程级默认缓存（召回路径共用一份，避免每次新建丢命中）
let _default = null;
export function defaultEmbedCache() {
  if (!_default) _default = createEmbedCache();
  return _default;
}
export function resetDefaultEmbedCache() { _default = null; }
