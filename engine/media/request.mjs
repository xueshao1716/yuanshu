import { bananaModel } from '../../shared/model-capabilities.mjs';
// 尺寸属于请求参数，不是提示词魔法。此表是默认请求尺寸，并非上游能力声明。
const SIZES = { '1:1': '1024x1024', '2:3': '1024x1536', '3:2': '1536x1024',
  '3:4': '960x1280', '4:3': '1280x960', '4:5': '1024x1280', '5:4': '1280x1024',
  '16:9': '1472x832', '9:16': '832x1472', '21:9': '1792x768' };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function ratioKey(value) {
  const match = String(value).trim().match(/^(\d{1,3})\s*[:：/]\s*(\d{1,3})$/);
  if (!match || !+match[1] || !+match[2]) throw new Error('aspect_ratio 无效，须为正整数比例，如 2:3');
  const w = +match[1], h = +match[2], divisor = gcd(w, h);
  return `${w / divisor}:${h / divisor}`;
}

export function resolveImageRequest(args = {}, prompt = '') {
  const rawSize = args.size;
  let size;
  if (rawSize != null && rawSize !== '') {
    const m = String(rawSize).trim().match(/^(\d{2,5})\s*[xX×*]\s*(\d{2,5})$/);
    if (!m || +m[1] < 64 || +m[2] < 64 || +m[1] > 8192 || +m[2] > 8192) {
      throw new Error('size 无效，须为 64–8192 像素的 宽x高，如 1024x1536');
    }
    size = `${+m[1]}x${+m[2]}`;
  }
  const rawRatio = args.aspect_ratio ?? args.aspectRatio;
  let ratio = rawRatio != null ? ratioKey(rawRatio) : undefined;
  if (!size && !ratio) {
    const pixels = String(prompt).match(/\b(\d{2,4})\s*[xX×*]\s*(\d{2,4})\s*(?:pixels?\b|px\b|像素)/i);
    if (pixels && +pixels[1] >= 64 && +pixels[2] >= 64 && +pixels[1] <= 8192 && +pixels[2] <= 8192) {
      return resolveImageRequest({ ...args, size: `${+pixels[1]}x${+pixels[2]}` });
    }
    const explicit = String(prompt).match(/\b(\d{1,2})\s*[:：]\s*(\d{1,2})\b/);
    if (explicit && +explicit[1] && +explicit[2] && SIZES[ratioKey(explicit[0])]) ratio = ratioKey(explicit[0]);
    else if (/横版|横屏|宽屏|宽幅|landscape/i.test(prompt)) ratio = '16:9';
    else if (/竖版|竖屏|纵版|长图|vertical|portrait/i.test(prompt)) ratio = '9:16';
  }
  const tier = bananaModel(args.modelId)?.tier;
  if (tier) {
    const edge = tier * 1024;
    // Dragon's Nano Banana 2.1 tier is part of the model ID. Its 2:3 and
    // 3:2 wire sizes are fixed, not rounded multiples of the longest edge.
    const fixedFrame = (!args.provider || args.provider === 'dragon') &&
      /^nano-banana-2\.1-[12]k$/i.test(args.modelId);
    const frames = ['2:3','3:2'];
    if (fixedFrame && !size && frames.includes(ratio)) size = SIZES[ratio];
    const compatible = fixedFrame && frames.some(frame => size === SIZES[frame]);
    const short = Math.round(edge * 2 / 3);
    const unsupported = fixedFrame && (size === short+'x'+edge || size === edge+'x'+short);
    if (size && (unsupported || (!compatible && Math.max(...size.split('x').map(Number)) !== edge)))
      throw Error(`Banana ${tier}K 型号与请求像素 ${size} 冲突，请核对尺寸`);
    if (!size) {
      const [w,h] = (ratio || '1:1').split(':').map(Number);
      const scale = edge / Math.max(w,h);
      if (Math.min(w,h)*scale < 64) throw Error('Banana 画幅过窄');
      size = Math.round(w*scale)+'x'+Math.round(h*scale);
    }
  }
  if (ratio && !size && !SIZES[ratio]) throw new Error(`暂未配置比例 ${ratio} 的默认尺寸，请明确传 size（宽x高）`);
  if (size && ratio) {
    const [w, h] = size.split('x').map(Number), [rw, rh] = ratio.split(':').map(Number);
    if (Math.abs(w / h / (rw / rh) - 1) > 0.01) throw new Error(`size ${size} 与 aspect_ratio ${ratio} 冲突`);
  }
  return { ...(size || ratio ? { size: size || SIZES[ratio] } : {}), ...(ratio ? { aspectRatio: ratio } : {}) };
}
