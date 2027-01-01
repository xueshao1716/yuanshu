import { bananaModel } from '../../shared/model-capabilities.mjs';

const instruction = /^(?:请\s*)?(?:(?:帮我|给我)\s*)?(?:分别\s*)?(?:用|使用|调用|指定)\s*/;
const banana = /^(?:(?:nano|纳米)[-_\s]*)?(?:banana|香蕉)(?:[-_\s]*(pro|二代|三代|\d+(?:\.\d+)?(?![\d.]|\s*k)))?(?=\d+\s*k|\s|[-_,，:：、+&和与及跟各分别]|模型|画|绘|出|生|做|制作|给|帮|$)/i;
const gpt = /^(?:OpenAI|GPT[- ]?Image(?:\s+(\d+(?:\.\d+)?)(?![\d.]|\s*k))?)(?=\s|[,，:：、+&和与及跟各分别]|模型|画|绘|生|出|$)/i;
const join = /^(?:[-_\s]*\d+\s*k)?\s*(?:模型\s*)?(?:以及|[、,，+&和与及跟])\s*(?:(?:再|也)?(?:使用|用)\s*)?/i;
const nextClause = /[,，;；]\s*(?:再|也|然后|另)?(?:使用|用|调用|指定)\s*/;

function selector(text, models) {
  const match = text.match(banana);
  if (match) {
    const variant = ({二代:'2',三代:'3'})[match[1]] || match[1]?.toLowerCase();
    return {name:match[0], request:{kind:'banana',variant}};
  }
  const openai = text.match(gpt);
  if (openai) return {name:openai[0],request:{kind:'gpt',version:openai[1]}};
  const id = text.match(/^[\w./:-]+/)?.[0];
  if (!id) return null;
  const model = models.find(m=>m.id===id || m.provider+'/'+m.id===id);
  if (model) return {name:id,request:{kind:'model',modelId:model.id,...(model.id===id?{}:{provider:model.provider})}};
  if (/^gpt-image-\d/i.test(id)) return {name:id,request:{kind:'model',modelId:id}};
  return null;
}

// Parse only a leading instruction and adjacent model names or repeated verbs.
// This is also a non-throwing probe: validation belongs to dispatch.
export function imageModelRequests(text, models = []) {
  const prefix = String(text || '').trim().replace(/^\[语音转写\]\s*/, '');
  const start = prefix.match(instruction);
  if (!start) return [];
  const requests = [];
  let rest = prefix.slice(start[0].length).replace(/“[^”]*”|‘[^’]*’|"[^"]*"|「[^」]*」/g,'~');
  let current = selector(rest,models);
  while (current) {
    const {name,request} = current;
    rest = rest.slice(name.length);
    const separator = rest.match(join) || rest.match(nextClause);
    const after = separator && rest.slice(separator.index+separator[0].length);
    current = after && selector(after,models);
    if (request.kind==='banana') {
      const part = current ? rest.slice(0,separator.index+separator[0].length) : rest;
      const tiers = [...part.matchAll(/(?:^|[^\da-z.])(\d+)\s*k(?![a-z\d])/ig)].map(m=>Number(m[1]));
      request.tier = tiers[0];
      if (tiers.some(k=>![1,2,4].includes(k)) || new Set(tiers).size>1) request.invalidTier = true;
    }
    requests.push(request);
    rest = after;
  }
  return requests;
}

export function bananaRequest(text) {
  const [request] = imageModelRequests(text);
  if (request?.kind !== 'banana') return null;
  if (request.invalidTier)
    throw Error('Banana 请明确选择一个分辨率：1K、2K 或 4K');
  return { variant:request.variant, tier:request.tier };
}

export function matchesImageRequest(m, request) {
  if (request.kind === 'gpt') {
    const id = m.id.split('/').pop().toLowerCase();
    return id.startsWith('gpt-image-') && (!request.version || id.split('-')[2]===request.version);
  }
  if (request.kind === 'model') return m.id===request.modelId && (!request.provider || m.provider===request.provider);
  const spec = bananaModel(m.id);
  return spec && (!request.variant || request.variant === spec.variant) &&
    (!request.tier || request.tier === spec.tier);
}

export function matchBanana(models, request) {
  const hits = models.filter(m => matchesImageRequest(m,request));
  if (!hits.length) throw Error('指定的 Banana 型号或分辨率未配置、不可用或与已选模型冲突，请核对绘图通道');
  // Prefer an unqualified model, then the lowest configured tier. No cross-model retry.
  return hits.sort((a,b)=>(bananaModel(a.id).tier || 0) - (bananaModel(b.id).tier || 0))[0];
}
