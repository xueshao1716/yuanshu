import { portraitFor } from './companion-state.mjs';
export const SKINS = [
  { id: 'portrait', label: '状态立绘', detail: '随当前状态切换姿态' },
  { id: 'wardrobe-jk', label: 'JK 制服', detail: '清爽学院风 · 百褶裙' },
  { id: 'wardrobe-skirt', label: '卡其短裙', detail: '卡其色短裙 · 过膝袜' },
  { id: 'wardrobe-trousers', label: '长裤通勤', detail: '简洁利落 · 日常工作' },
  { id: 'wardrobe-collar', label: '轻熟镂空', detail: '柔和光线 · 轻熟风' },
  { id: 'wardrobe-openai', label: '冷调人像', detail: '冷调棚拍 · 正式感' },
];
import { GALLERIES, OFFICIAL, POSES } from '../../../../engine/portrait-presets.mjs';
export { GALLERIES, OFFICIAL, POSES };
export function galleryImage(id, images, action = 'neutral') {
  return images?.[action] || images?.neutral || imageForSkin(id, action);
}
const SKIN_IMAGES = {
  'wardrobe-jk': '/assets/portraits/yuanshu-wardrobe-jk-v1.png',
  'wardrobe-skirt': '/assets/portraits/yuanshu-wardrobe-skirt-v1.png',
  'wardrobe-trousers': '/assets/portraits/yuanshu-wardrobe-trousers-v1.png',
  'wardrobe-collar': '/assets/portraits/yuanshu-wardrobe-collar-v1.png',
  'wardrobe-openai': '/assets/portraits/yuanshu-wardrobe-openai-v1.png',
};
const AUTHOR_STATE_IMAGES = {
  working: '/assets/portraits/yuanshu-life-working-author-v2.webp',
  reading: '/assets/portraits/yuanshu-life-reading-author-v2.webp',
  resting: '/assets/portraits/yuanshu-life-resting-author-v2.webp',
  daydreaming: '/assets/portraits/yuanshu-life-daydreaming-author-v2.webp',
  listening: '/assets/portraits/yuanshu-life-listening-author-v3.webp',
  responding: '/assets/portraits/yuanshu-life-responding-author-v2.webp',
  neutral: '/assets/portraits/yuanshu-life-listening-author-v3.webp',
};
const UNIFORM_STATE_IMAGES = {
  working: '/assets/portraits/yuanshu-life-working-v3.webp',
  reading: '/assets/portraits/yuanshu-life-reading-v3.webp',
  resting: '/assets/portraits/yuanshu-life-resting-v3.webp',
  daydreaming: '/assets/portraits/yuanshu-life-daydreaming-v3.webp',
  listening: '/assets/portraits/yuanshu-life-listening-v3.webp',
  responding: '/assets/portraits/yuanshu-life-responding-v3.webp',
  neutral: '/assets/portraits/yuanshu-life-listening-v3.webp',
};
const DAILY_STATE_IMAGES = {
  working: '/assets/portraits/yuanshu-life-working-v1.webp',
  reading: '/assets/portraits/yuanshu-life-reading-v1.webp',
  resting: '/assets/portraits/yuanshu-life-resting-v1.webp',
  daydreaming: '/assets/portraits/yuanshu-life-daydreaming-v1.webp',
  listening: '/assets/portraits/yuanshu-life-listening-v1.webp',
  responding: '/assets/portraits/yuanshu-life-responding-v1.webp',
  neutral: '/assets/portraits/yuanshu-life-listening-v1.webp',
};
// 2026-11-07：按 记忆/人格定义.json 的 appearance/hairstyle/clothing/scenarioOutfits
// 用 buildIdentityPrompt(def) 作母提示词重画的一套（齐耳短发 · 雾蓝灰卫衣）。
const V2_STATE_IMAGES = {
  working: '/assets/portraits/yuanshu-v2-working.webp',
  reading: '/assets/portraits/yuanshu-v2-reading.webp',
  resting: '/assets/portraits/yuanshu-v2-resting.webp',
  daydreaming: '/assets/portraits/yuanshu-v2-daydreaming.webp',
  listening: '/assets/portraits/yuanshu-v2-listening.webp',
  responding: '/assets/portraits/yuanshu-v2-responding.webp',
  neutral: '/assets/portraits/yuanshu-v2-listening.webp',
};
const SKIN_IDS = new Set(SKINS.map(s => s.id));
const STUDIO_IMAGES = {
  neutral: '/assets/portraits/studio-neutral.png',
  working: '/assets/portraits/studio-neutral.png',
  reading: '/assets/portraits/studio-neutral.png',
  resting: '/assets/portraits/studio-neutral.png',
  listening: '/assets/portraits/studio-neutral.png',
  responding: '/assets/portraits/studio-neutral.png',
  daydreaming: '/assets/portraits/studio-neutral.png',
};

const GPT_STATE_IMAGES = {
  neutral: '/assets/portraits/gpt-neutral.png',
  working: '/assets/portraits/gpt-working.png',
  reading: '/assets/portraits/gpt-reading.png',
  resting: '/assets/portraits/gpt-resting.png',
  // 没画的两种状态复用最接近的
  listening: '/assets/portraits/gpt-neutral.png',
  responding: '/assets/portraits/gpt-neutral.png',
  daydreaming: '/assets/portraits/gpt-resting.png',
};

const GALLERY_IDS = new Set(GALLERIES.map(s => s.id));
export const normalizeSkin = value => {
  if (GALLERY_IDS.has(value)) return value;
  // Migrate the previous fixed-outfit preference to the complete alternate
  // gallery so an upgrade never leaves the companion frozen on one image.
  if (SKIN_IDS.has(value)) return value === 'portrait' ? 'portrait' : 'portrait-life';
  return 'portrait';
};
export const normalizeMode = value => value === 'roam' ? 'roam' : 'corner';
export const canRoam = _skin => false;
export function imageForSkin(skin, action = 'neutral') {
  // Keep direct callers of the legacy helper stable while UI preferences use
  // the gallery migration above.
  if (SKIN_IMAGES[skin]) return SKIN_IMAGES[skin];
  const normalized = normalizeSkin(skin);
  if (normalized === 'portrait-salt') {
    const pose = ['working', 'reading', 'resting', 'responding', 'daydreaming', 'wave', 'stretch', 'lookaround'].includes(action) ? action : 'listening';
    return `/assets/portraits/yuanshu-salt-${pose}-v1.webp`;
  }
  if (normalized === 'portrait-tide') {
    const pose = ['working', 'reading', 'resting', 'responding', 'daydreaming'].includes(action) ? action : 'listening';
    return `/assets/portraits/yuanshu-tide-${pose}.webp`;
  }
  if (normalized === 'portrait-studio') return STUDIO_IMAGES[action] || STUDIO_IMAGES.neutral;
  if (normalized === 'portrait-gpt') return GPT_STATE_IMAGES[action] || GPT_STATE_IMAGES.neutral;
  if (normalized === 'portrait-life') return AUTHOR_STATE_IMAGES[action] || AUTHOR_STATE_IMAGES.neutral;
  if (normalized === 'portrait-uniform') return UNIFORM_STATE_IMAGES[action] || UNIFORM_STATE_IMAGES.neutral;
  if (normalized === 'portrait-daily') return DAILY_STATE_IMAGES[action] || DAILY_STATE_IMAGES.neutral;
  if (normalized === 'portrait-v2') return V2_STATE_IMAGES[action] || V2_STATE_IMAGES.neutral;
  return portraitFor(action).src;
}
export function widgetSize(viewport, large = false) {
  const mobile = viewport.width <= 600 || (viewport.width <= 960 && viewport.height <= 500);
  const width = mobile ? (large ? 100 : 72) : (large ? 192 : 132);
  const height = mobile ? (large ? 120 : 84) : (large ? 236 : 164);
  return { width: Math.max(0, Math.min(width, viewport.width - 24)), height: Math.max(0, Math.min(height, viewport.height - (mobile ? 116 : 40))) };
}
export function clampPosition(point, viewport, large = false) {
  const { width, height } = widgetSize(viewport, large);
  const bottom = viewport.width <= 600 ? 104 : viewport.height >= 520 ? 112 : 28;
  return {
    x: Math.max(12, Math.min(viewport.width - width - 12, Number.isFinite(point.x) ? point.x : 12)),
    y: Math.max(12, Math.min(viewport.height - height - bottom, Number.isFinite(point.y) ? point.y : 12)),
  };
}
// Compact restore button bounds: keep it above the mobile composer/navigation
// while leaving a comfortable edge gutter on desktop.
export function clampFloatingPosition(point, viewport) {
  const width = 72;
  const height = 72;
  const safeBottom = viewport.width <= 600 ? 104 : 28;
  return {
    x: Math.max(12, Math.min(Math.max(12, viewport.width - width - 12), Number.isFinite(point.x) ? point.x : viewport.width - width - 20)),
    y: Math.max(12, Math.min(Math.max(12, viewport.height - height - safeBottom), Number.isFinite(point.y) ? point.y : viewport.height - height - safeBottom)),
  };
}
export function collapsedPosition(viewport) {
  return clampFloatingPosition({ x: viewport.width - 84, y: viewport.height - 132 }, viewport);
}
export function panelPosition(point, viewport, height, large = false) {
  const size = widgetSize(viewport, large);
  const width = Math.min(360, viewport.width - 24);
  const maxHeight = Math.min(height, viewport.height - 24);
  const before = point.x - width - 12;
  const after = point.x + size.width + 12;
  const left = before >= 12 ? before : after + width <= viewport.width - 12 ? after : (viewport.width - width) / 2;
  return {
    width, maxHeight, left,
    top: Math.max(12, Math.min(viewport.height - maxHeight - 12, point.y + size.height - maxHeight)),
  };
}
export const movedEnough = (start, now) => Math.hypot(start.x - now.x, start.y - now.y) > 6;
