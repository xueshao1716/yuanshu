// 模型池健康与缓存可观测（2026-12-25，借鉴 Aieyra With 的 provider/usage 可观测性）：
// 纯前端汇总：把服务商模型上已有的 verification 字段收成总数/通过/失败/未验证；缓存命中率 = cacheRead / input。
export function summarizeModelHealth(providers = []) {
  let total = 0, ok = 0, failed = 0, unverified = 0;
  const failures = [];
  for (const p of Array.isArray(providers) ? providers : []) {
    for (const m of Array.isArray(p?.modelItems) ? p.modelItems : []) {
      if (m?.canVerify === false) continue;
      total++;
      const v = m?.verification;
      if (v?.ok === true) ok++;
      else if (v) { failed++; failures.push({ provider: String(p?.provider || ''), id: String(m?.id || ''), status: String(v.status || ''), message: String(v.message || '') }); }
      else unverified++;
    }
  }
  return { total, ok, failed, unverified, failures };
}

export function providerHealth(provider) {
  return summarizeModelHealth([provider]);
}

export function cacheHitRate(stat) {
  const input = Number(stat?.input) || 0;
  const cache = Number(stat?.cacheRead) || 0;
  if (input <= 0) return 0;
  return Math.max(0, Math.round((cache / input) * 100));
}
