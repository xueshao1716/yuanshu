// 裸创作意图的澄清门：没有作品内容时，先让用户把灵感说清楚。
// 这里故意只匹配快捷话题的精确文案，避免误伤已经包含具体需求的创作请求。
const BARE_CREATIVE_INTENT = /^把我的灵感变成作品[。.!！?？\s]*$/u;
const WELCOME_DRAFT = '我有一个灵感，想先跟你聊聊。请先听我描述，不要直接执行；理解后再问我想做成什么作品。';

export const CREATIVE_INTENT_PROMPT = [
  '【创作意图澄清门】',
  '用户目前只表达了创作意愿，还没有描述灵感内容。',
  '先请用户描述灵感内容，再询问想做成哪一类作品（例如视频、图片、文章或其他形式）。',
  '在用户给出具体内容和作品类型之前，不要直接执行或生成作品；禁止调用工具。',
  '禁止查询历史记忆自行挑选任务，也不要把历史中的其他任务当成这次灵感。',
].join('\n');

export function isBareCreativeIntent(value) {
  const text = String(value ?? '').trim();
  return text === WELCOME_DRAFT || BARE_CREATIVE_INTENT.test(text);
}

export function buildCreativeIntentPrompt(message) {
  return `${String(message ?? '').trim()}\n\n${CREATIVE_INTENT_PROMPT}`;
}
