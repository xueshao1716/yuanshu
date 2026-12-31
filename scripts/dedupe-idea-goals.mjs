#!/usr/bin/env node
// 预演：node scripts/dedupe-idea-goals.mjs --root <工作区绝对路径>
// 执行：确认无并发写入后追加 --apply；备份与目标执行.json 同目录，恢复时用备份替换原文件。
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { atomicWriteJson } from '../engine/atomic-io.mjs';
import { GOALS_FILE, mergeGoals, parseGoals } from '../engine/idea-goals.mjs';

export function dedupeIdeaGoals({ root, apply = false } = {}) {
  if (!root || !path.isAbsolute(root)) throw new Error('需要工作区绝对路径');
  const file = path.join(root, GOALS_FILE);
  if (!fs.lstatSync(file).isFile()) throw new Error('目标台账不是普通文件');
  const raw = fs.readFileSync(file);
  const doc = parseGoals(new TextDecoder('utf-8', { fatal: true }).decode(raw));
  const items = mergeGoals(doc.items);
  const before = doc.items.length;
  const after = items.length;
  const report = { before, after, removed: before - after, applied: false };
  if (apply !== true || before === after) return report;

  const backup = file + '.' + Date.now() + '.bak';
  fs.writeFileSync(backup, raw, { flag: 'wx', mode: 0o600, flush: true });
  if (!fs.readFileSync(backup).equals(raw) || !fs.readFileSync(file).equals(raw)) {
    throw new Error('备份不符或原台账已有变化，取消迁移');
  }
  atomicWriteJson(file, { ...doc, items });
  return { ...report, applied: true, backup };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({ options: { root: { type: 'string' }, apply: { type: 'boolean' } } });
    console.log(JSON.stringify(dedupeIdeaGoals(values)));
  } catch {
    // JSON.parse 异常可能含原文，不向终端/日志透传。
    console.error('迁移失败，请检查台账、目录及备份。用法：node scripts/dedupe-idea-goals.mjs --root <工作区绝对路径> [--apply]');
    process.exitCode = 1;
  }
}
