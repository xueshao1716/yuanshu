#!/usr/bin/env node
// scripts/verify-models.mjs —— 一条命令验证文本模型（2026-12-15）
//
// 用法（元枢服务需在运行）：
//   node scripts/verify-models.mjs --provider deepseek
//   node scripts/verify-models.mjs --provider Aiken --json
//   node scripts/verify-models.mjs --all
//   node scripts/verify-models.mjs --provider deepseek --base http://127.0.0.1:8787 --token <token>
//
// 行为：读 /api/models/manage → 对选中的服务商逐个模型调 /api/models/verify（真实短文本请求，可能产生少量费用）。
// 结果会写回模型配置；退出码 0=全部通过，1=有失败/参数错误。
// 令牌默认读仓库根的 .token，或用 --token / YUANSHU_TOKEN。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback = '') => { const i = args.indexOf(`--${name}`); return i >= 0 ? String(args[i + 1] ?? '') : fallback; };
const has = (name) => args.includes(`--${name}`);

const base = (opt('base', process.env.YUANSHU_BASE || 'http://127.0.0.1:8787')).replace(/\/+$/, '');
let token = opt('token', process.env.YUANSHU_TOKEN || '');
if (!token) { try { token = fs.readFileSync(path.join(ROOT, '.token'), 'utf8').trim(); } catch {} }
const provider = opt('provider', '');
const all = has('all');
const json = has('json');

if (!token) { console.error('缺少令牌：把元枢的令牌放到仓库根 .token，或用 --token / YUANSHU_TOKEN 指定'); process.exit(1); }
if (!provider && !all) {
  console.error('用法：node scripts/verify-models.mjs --provider <服务商>  或  --all');
  process.exit(1);
}

async function api(pathname, body) {
  const r = await fetch(`${base}${pathname}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120000),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error || `HTTP ${r.status}`);
  return data;
}

let manage;
try { manage = await api('/api/models/manage'); }
catch (e) { console.error(`读取服务商失败（服务是否在运行？${base}）：${e?.message || e}`); process.exit(1); }

const providers = (manage.providers || []).filter(p => provider ? p.provider === provider : all);
if (!providers.length) {
  console.error(`没有找到服务商${provider ? `「${provider}」` : ''}。现有：${(manage.providers || []).map(p => p.provider).join('、') || '（无）'}`);
  process.exit(1);
}

const plan = [];
for (const p of providers) for (const m of (p.modelItems || [])) if (m.canVerify !== false) plan.push({ provider: p.provider, id: m.id });
if (!plan.length) { console.log('这些服务商没有可做文本验证的模型（媒体模型请在对应工具里验证）。'); process.exit(0); }

if (!json) console.log(`将验证 ${plan.length} 个文本模型（每个发一次真实短文本请求，可能产生少量费用）…`);

const results = [];
let ok = 0, failed = 0;
for (let i = 0; i < plan.length; i++) {
  const { provider: prov, id } = plan[i];
  let result;
  try { result = await api('/api/models/verify', { provider: prov, modelId: id }); }
  catch (e) { result = { ok: false, status: 'failed', message: e?.message || '验证失败' }; }
  const passed = result?.ok === true;
  if (passed) ok++; else failed++;
  results.push({ provider: prov, modelId: id, ok: passed, status: result?.status || '', message: result?.message || '', latencyMs: result?.latencyMs ?? null });
  if (!json) {
    const label = passed ? '✓' : '✗';
    const tail = passed ? `${result?.latencyMs ?? '?'}ms` : `${result?.status || 'failed'}：${String(result?.message || '').slice(0, 80)}`;
    console.log(`[${i + 1}/${plan.length}] ${label} ${prov}/${id}  ${tail}`);
  }
}

if (json) console.log(JSON.stringify({ ok: failed === 0, passed: ok, failed, results }, null, 2));
else console.log(`\n完成：通过 ${ok} 个，未通过 ${failed} 个（结果已写回模型配置）`);
process.exit(failed ? 1 : 0);
