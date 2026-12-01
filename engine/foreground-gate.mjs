// ===== foreground-gate.mjs —— 统一前台优先（2026-12-01，参考 Hermes background_review）=====
//
// 后台模型调用（后台子代理等）在每次调模型前问一句：伙伴现在有没有正在进行的对话/语音？
// 有就先等一会儿再调。原则（同 Hermes）：
//   - 前台永远不等后台；后台让路但**有上限**，等够 maxWaitMs 照样继续，绝不永久挂起；
//   - 后台自己的父会话不算（父轮次在等它的结果时不能互等）；
//   - 没装探针（单测/独立脚本）= 永远空闲，行为和以前一样。
// 培养任务按 2026-10-07 的决定不接这里（只给实时语音让路，走它自己的 admission）。

let probe = null;

/** server 启动时装一次：fn(excludeSessionId) → 是否有前台忙。 */
export function setForegroundProbe(fn) {
  probe = typeof fn === "function" ? fn : null;
}

export function isForegroundBusy(excludeSessionId = "") {
  if (!probe) return false;
  try { return !!probe(String(excludeSessionId || "")) } catch { return false }
}

const sleep = (ms, signal) => new Promise((resolve) => {
  if (signal?.aborted) return resolve();
  const t = setTimeout(done, ms);
  function done() { clearTimeout(t); signal?.removeEventListener?.("abort", done); resolve() }
  signal?.addEventListener?.("abort", done, { once: true });
});

/** 前台忙就等，直到空闲 / 超过 maxWaitMs / signal 取消。返回 { waitedMs, timedOut }。 */
export async function waitForegroundIdle({ excludeSessionId = "", maxWaitMs = 60000, pollMs = 1000, signal, now = Date.now } = {}) {
  const start = now();
  while (isForegroundBusy(excludeSessionId)) {
    if (signal?.aborted) break;
    if (now() - start >= maxWaitMs) return { waitedMs: now() - start, timedOut: true };
    await sleep(pollMs, signal);
  }
  return { waitedMs: now() - start, timedOut: false };
}
