import { bananaModel } from '../../shared/model-capabilities.mjs';

// Only an instruction prefix selects a model. "画一根香蕉" is a subject.
export function bananaRequest(text) {
  const prefix = String(text || '').trim().replace(/^\[语音转写\]\s*/, '');
  const match = prefix.match(/^(?:请\s*)?(?:帮我\s*|给我\s*)?(?:用|使用|调用|指定)\s*(?:(?:nano|纳米)[-_\s]*)?(?:banana|香蕉)(?:[-_\s]*(pro|二代|三代|\d+(?:\.\d+)?(?![\d.k])))?(?=\d+\s*k|\s|[-_,，:：]|模型|画|绘|出|生|做|制作|给|帮|$)/i);
  if (!match) return null;
  const variant = ({二代:'2',三代:'3'})[match[1]] || match[1]?.toLowerCase();
  const rest = prefix.slice(match[0].length).replace(/“[^”]*”|"[^"]*"|「[^」]*」/g, '');
  const tiers = [...rest.matchAll(/(?:^|[^\da-z.])(\d+)\s*k(?![a-z\d])/ig)].map(m=>Number(m[1]));
  if (tiers.some(k=>![1,2,4].includes(k)) || new Set(tiers).size>1)
    throw Error('Banana 请明确选择一个分辨率：1K、2K 或 4K');
  return { variant, tier: tiers[0] };
}

export function matchBanana(models, request) {
  const hits = models.filter(m => {
    const spec = bananaModel(m.id);
    return spec && (!request.variant || request.variant === spec.variant) &&
      (!request.tier || request.tier === spec.tier);
  });
  if (!hits.length) throw Error('指定的 Banana 型号或分辨率未配置、不可用或与已选模型冲突，请核对绘图通道');
  // Prefer an unqualified model, then the lowest configured tier. No cross-model retry.
  return hits.sort((a,b)=>(bananaModel(a.id).tier || 0) - (bananaModel(b.id).tier || 0))[0];
}
