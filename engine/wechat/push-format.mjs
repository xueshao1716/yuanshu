// 微信主动推送：保留正文结构和结论，长消息由通知层按自然边界拆分。
import { stripMarkdownForWechat } from './ilink.mjs';

function clip(text, n) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}

function cleanPushBody(value) {
  return stripMarkdownForWechat(String(value || '').trim())
    .replace(/^(?:正文（可发版）|可发版)\s*[:：]?\s*/u, '')
    .replace(/^按要求未调用发送工具[^\n]*$/gmu, '')
    .trim();
}

const KIND_ICON = { task: '🗓', agent: '💬', cultivation: '🌱', system: '⚙️', delivery: '📦' };

/** 把一条通知整理成手机上能读的卡片 */
export function formatWechatPush({ title = '', body = '', kind = 'agent', now = new Date(), sender = '', summary = '', facts = [] } = {}) {
  // 2026-10-30 伙伴原话：抬头别写「元枢」，结尾别写「详情在元枢」，要说清什么事。
  // sender = 人设名（小语）；summary = 一句话说明这条是什么事。
  const head = clip(stripMarkdownForWechat(String(title || '').trim()) || String(sender || '').trim() || '元枢', 40);
  const rawBody = cleanPushBody(body);
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const icon = KIND_ICON[kind] || '💬';
  const label = sender && !head.includes(sender) ? `${head}｜${sender}` : head;
  const lines = [`${icon} ${label}`, '━━━━━━━━'];
  lines.push(rawBody || '（无正文）');
  // 2026-10-30：数据从"一行挤三个"改成"一条一行"——手机上更好扫读
  const factLines = (Array.isArray(facts) ? facts : []).map((x) => String(x || '').trim()).filter(Boolean).slice(0, 4);
  if (factLines.length) {
    lines.push('');
    for (const f of factLines) lines.push(`· ${clip(f, 40)}`);
  }
  if (factLines.length) lines.push('');
  lines.push(summary ? `—— ${time} · ${clip(String(summary), 30)}` : `—— ${time}`);
  return lines.join('\n');
}
