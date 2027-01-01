import { imageVerificationFacts } from './dimensions.mjs';
import { localImageUrl } from './embed.mjs';
import { matchesImageRequest } from './banana.mjs';

export function requestsMultipleModels(text) {
  return /(?:不同|各种|各个|每个|所有|全部|多种|多家|几个|多|多个|各家|[两二三四五六七八九\d]+个)(?:的)?(?:绘图|图像|图形|生图|画图)?模型|(?:模型|通道).{0,10}(?:各画|分别画|各出|各生成|各一张)/.test(text);
}

// 只截明确的派发/完成承诺，保留澄清、拒绝及非绘图交付。
export function claimsImageWork(text) {
  return /(?:已经?|正在|刚刚?|都已|都在).{0,12}(?:发出|提交|派发|后台画|排队|绘制|生成|出图|画好|画完|画出来|开画)|(?:后台|系统|模型).{0,8}(?:在画|在跑|在出图|绘制中)|(?:绘制|出图|生成|排队)中|画好了|出完就.{0,8}显示/.test(text);
}

function modelLabel(value) {
  const label = String(value || '').trim();
  return /^[\p{L}\p{N}_.:/@+ -]{1,120}$/u.test(label) && !label.includes('://') ? label : '';
}

// 不把上游错误、签名 URL 或提示词拼进面向用户的收据。
function failureReason(text) {
  if (/尺寸|画幅|像素|size|aspect.ratio/i.test(text)) return '尺寸或比例不支持';
  if (/401|403|权限|未授权/.test(text)) return '通道未授权';
  if (/429|限流/.test(text)) return '通道限流';
  if (/超时|timeout/i.test(text)) return '请求超时';
  if (/模型不支持|未配置|不可用|不支持.*模型/.test(text)) return '模型不可用';
  return '未能出图';
}

export function imageCallReceipt(args, out) {
  const requested = [args?.provider, args?.modelId].filter(Boolean).join('/');
  return { name: modelLabel(out?.media?.model) || modelLabel(requested) || '未指定模型',
    model: { id: String(args?.modelId || ''), provider: String(args?.provider || '') },
    pending: !!out?.imageBatchId, uncertain: !!out?.uncertain,
    failure: out?.isError ? failureReason(out.text) : '' };
}

// 以通过媒体交付门的本地图片为准，不能靠工具文字、完成次序或模型自报配对。
export function imageTurnReport(calls, media, requests = [], multiImage = false) {
  const pictures = media.filter(m => m.type === 'image' && localImageUrl(m.url));
  const lines = [];
  let delivered = 0, failed = 0;
  for (const [id, call] of calls) {
    const index = pictures.findIndex(m => m.toolCallId === id);
    let status;
    if (index >= 0) {
      delivered++;
      status = '图 ' + (index + 1) + '，' + (imageVerificationFacts(pictures[index].verification) || '像素未核验');
    } else if (call.uncertain) status = '结果待核实，请勿重复提交';
    else if (call.pending) status = '已受理，后台绘制中';
    else if (call.failure) {
      failed++;
      status = '失败：' + call.failure;
    } else status = '未交付，未收到可展示的新图片';
    lines.push('- ' + call.name + '：' + status);
  }
  if (requests.length > 1) {
    for (const request of requests) {
      if ([...calls.values()].some(call => matchesImageRequest(call.model, request))) continue;
      const label = request.kind === 'gpt' ? ['GPT Image', request.version]
        : request.kind === 'banana' ? ['Banana', request.variant, request.tier && request.tier + 'K']
        : [modelLabel(request.modelId) || '指定模型'];
      lines.push('- ' + label.filter(Boolean).join(' ') + '：未收到此模型的调用回执');
    }
  } else if (multiImage && new Set([...calls.values()].map(call => call.name)).size === 1) {
    lines.push('- 未收到其他模型的调用回执。');
  }
  return { delivered, text: ['绘图结果：已交付 ' + delivered + ' 张，' + failed + ' 次失败。', ...lines].join('\n') };
}

// 收据已经逐张说明型号及核验结果；SDK 存档只补图，不能追加第二份说明。
export function mediaWithReport(calls, media) {
  return media.map(m => m.type === 'image' && calls.has(m.toolCallId) ? { type: m.type, url: m.url } : m);
}
