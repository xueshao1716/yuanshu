#!/usr/bin/env node
// 生成/读取今天的晨报快照：node scripts/brief-today.mjs [--ws D:/pi-workspace] [--agent-dir ~/.pi/agent] [--refresh]
import path from 'node:path';
import os from 'node:os';
import { ensureCachedBrief } from '../engine/morning-brief.mjs';

const argv = process.argv.slice(2);
function flag(name) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : undefined;
}
const wsArg = flag('ws');
const agentArg = flag('agent-dir');
const wsRoot = typeof wsArg === 'string' ? wsArg : (process.env.YUANSHU_WORKSPACE || 'D:/pi-workspace');
const agentDir = typeof agentArg === 'string' ? agentArg : (process.env.YUANSHU_AGENT_DIR || path.join(os.homedir(), '.pi', 'agent'));
const r = ensureCachedBrief(wsRoot, { agentDir, now: new Date(), force: flag('refresh') !== undefined });
if (!r.ok) { console.error('晨报快照生成失败'); process.exit(1); }
console.log(JSON.stringify({ ok: true, cached: r.cached, date: r.date, file: r.file, headline: r.brief?.headline || '', nights: r.brief?.night?.runs ?? 0, lines: r.brief?.lines || [] }, null, 2));
