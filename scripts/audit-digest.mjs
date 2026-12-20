#!/usr/bin/env node
// 动作审计日报 CLI：node scripts/audit-digest.mjs [--day YYYY-MM-DD] [--limit 20] [--ws D:/pi-workspace] [--no-write]
// 输出按天压缩摘要（不是全量 JSONL）；默认同时写 记忆/运行时/动作审计/<day>.md。
import path from 'node:path';
import { buildAuditDigest, localDay } from '../engine/audit-digest.mjs';

const argv = process.argv.slice(2);
function flag(name) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : undefined;
}
const day = flag('day');
const limit = flag('limit');
const ws = flag('ws');
const wsRoot = typeof ws === 'string' ? ws : (process.env.YUANSHU_WORKSPACE || 'D:/pi-workspace');
const write = flag('no-write') === undefined;
const r = await buildAuditDigest(wsRoot, {
  day: typeof day === 'string' ? day : localDay(Date.now()),
  limit: limit !== undefined ? Number(limit) : 20,
  now: Date.now(),
  write,
});
if (!r.ok) { console.error(r.error); process.exit(1); }
console.log(r.text);
if (r.digestPath) console.log(`\n（已写入 ${path.relative(wsRoot, r.digestPath).replace(/\\/g, '/')}）`);
