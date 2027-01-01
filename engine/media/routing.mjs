import { effectiveCapabilities } from '../../shared/model-capabilities.mjs';
import { imageModelRequests, matchBanana, matchesImageRequest } from './banana.mjs';

export function imageCandidates(models, intent = {}, prompt = '', requests = imageModelRequests(prompt,models)) {
  let hits = models.filter(m => m.enabled !== false && effectiveCapabilities(m).image);
  const provider = String(intent.provider || '').trim();
  const modelId = String(intent.modelId || '').trim();
  let explicit = !!(provider || modelId);
  if (explicit) {
    hits = hits.filter(m => (!provider || m.provider === provider) && (!modelId || m.id === modelId));
  }
  if (requests.some(r=>r.invalidTier)) throw Error('Banana 请明确选择一个分辨率：1K、2K 或 4K');
  if (requests.length===1 && requests[0].kind==='banana') return [matchBanana(hits,requests[0])];
  if (requests.length) {
    if (requests.length>1 && !modelId) throw Error('点名了多个绘图模型，请分别指定对应的 provider 和 modelId');
    hits = hits.filter(m=>requests.some(r=>matchesImageRequest(m,r)));
    explicit = true;
  }
  if (!modelId) hits = hits.filter(m => !/(?:^|[-_:])(edit|upscale|batch)(?:[-_:]|$)/i.test(m.id));
  if (!hits.length) throw new Error(explicit ? '指定的绘图模型未配置或不存在，请用 list_channels 核对 provider / modelId' : '未配置可用绘图模型');
  // Preserve catalog slots across families; compare versions only within a family.
  const groups = new Map();
  const slots = hits.map(m => {
    const id = m.id.toLowerCase().split('/').pop();
    const version = /(?:^|[-_])v?(\d+(?:\.\d+)*)(?=[-_]|$)/.exec(id);
    const family = version ? id.slice(0, version.index) : id;
    if (!groups.has(family)) groups.set(family, []);
    const group = groups.get(family);
    group.push({ model:m, version:version?.[1] || '' });
    return group;
  });
  for (const group of groups.values()) group.sort((a,b) => b.version.localeCompare(a.version,'en',{numeric:true}));
  hits = slots.map(group => group.shift().model);
  // Explicit selection must never silently become another model. Auto uses a
  // short, provider-diverse chain so one unhealthy provider cannot dominate.
  if (explicit) return [hits[0]];
  const candidates = [hits[0]];
  const providers = new Set([hits[0].provider]);
  for (const model of hits.slice(1)) {
    if (candidates.length >= 3) break;
    if (providers.has(model.provider) || /-edit(?:-|$)/i.test(model.id)) continue;
    candidates.push(model);
    providers.add(model.provider);
  }
  return candidates;
}

export async function runImageCandidates(candidates, generate) {
  const attempts = [];
  // Only DNS/connection-establishment failures prove that no image request was accepted.
  // Generic fetch failures and connection resets may occur after a billable submission.
  const preConnectFailure = (e) => {
    if (e?.status) return false;
    const codes = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT']);
    const cause = e?.cause || e;
    if (Array.isArray(cause?.errors)) return cause.errors.length > 0 && cause.errors.every(x => codes.has(x?.code));
    return codes.has(cause?.code);
  };
  for (const m of candidates) {
    const model = `${m.provider}/${m.id}`;
    try {
      const url = await generate(m);
      if (!url) throw new Error('图像模型未返回图片');
      attempts.push({ model, outcome: 'succeeded' });
      return { url, model, attempts };
    } catch (e) {
      attempts.push({ model, outcome: 'failed', ...(e.status ? { status: e.status } : {}) });
      // Do not retry policy/parameter errors, ambiguous timeouts or malformed successful responses.
      if ((e.code !== 'IMAGE_MODEL_MISSING' && e.status !== 429 && !preConnectFailure(e)) || attempts.length === candidates.length) {
        return { error: String(e.message || e), model, attempts };
      }
    }
  }
}
