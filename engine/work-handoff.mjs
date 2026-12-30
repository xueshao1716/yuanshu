import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { AUDIT_REL } from './audit-digest.mjs';
import { WORK_LEDGER_DIR } from './work-ledger.mjs';

export const AUTO_START = '<!-- auto-followup:start -->';
export const AUTO_END = '<!-- auto-followup:end -->';
export const WORK_MEMORY_REL = path.join('记忆','工作记忆.md');
export const FOLLOWUP_STATE_REL = path.join('记忆','运行时','自动跟进.json');
const HISTORY = '\n\n## 历史参考（原手工交接，非当前状态）\n\n';
const queues = new Map();
const hash = text => createHash('sha256').update(text).digest('hex');
export const dailyRel = day => path.join('记忆','工作日结',day+'.md');

export function serialize(root,run) {
  const key = process.platform==='win32'?root.toLowerCase():root;
  const pending = (queues.get(key)||Promise.resolve()).then(run,run);
  queues.set(key,pending);
  return pending.finally(()=>{ if (queues.get(key)===pending) queues.delete(key); });
}

export function snapshot(file) {
  try { return fs.readFileSync(file,'utf8'); }
  catch(e) { if (e.code==='ENOENT') return null; throw e; }
}
export function atomicWrite(file,text,expected) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const tmp = file+'.tmp-'+randomUUID();
  try {
    fs.writeFileSync(tmp,text,{flag:'wx'});
    if (expected!==undefined && snapshot(file)!==expected) throw new Error('检测到并发修改，保留原文件');
    fs.renameSync(tmp,file);
  } finally { fs.rmSync(tmp,{force:true}); }
}
function parts(old) {
  const start = old.indexOf(AUTO_START), end = old.indexOf(AUTO_END);
  const count = old.match(/<!--\s*auto-followup/gi)?.length || 0;
  if (count===0 && !/auto-followup:(start|end)/i.test(old)) return {manual:old,auto:''};
  if (count!==2 || start<0 || end<start || old.slice(0,start).trim())
    throw new Error('工作记忆自动区标记损坏，停止写入');
  const tail = old.slice(end+AUTO_END.length);
  const heading = tail.startsWith(HISTORY) ? HISTORY : HISTORY.replaceAll('\n','\r\n');
  return {auto:old.slice(start,end+AUTO_END.length),
    manual:tail.startsWith(heading)?tail.slice(heading.length):tail.replace(/^\r?\n\r?\n/,'')};
}
export function mergeWorkMemory(existing,block) {
  const {manual} = parts(existing??'');
  return block+HISTORY+manual;
}
export function prepareMemory(file,old,block,prev) {
  const {manual,auto} = parts(old??'');
  if (prev?.autoHash && old!==null && !auto) throw new Error('当前交接标记缺失');
  const archive = file+'.history-v1';
  if (old!==null && !fs.existsSync(file+'.bak-pre-auto-followup'))
    fs.writeFileSync(file+'.bak-pre-auto-followup',old,{flag:'wx'});
  const seal = archive+'.sha256';
  const recent = file+'.manual-latest';
  if (!fs.existsSync(archive) && !prev?.archiveHash && !fs.existsSync(seal))
    fs.writeFileSync(archive,manual,{flag:'wx'});
  const saved = snapshot(archive);
  const sealed = snapshot(seal);
  const expected = prev?.archiveHash || sealed || hash(manual);
  if (saved===null || hash(saved)!==expected || (sealed!==null && sealed!==expected))
    throw new Error('历史手工交接备份校验失败');
  if (!sealed) fs.writeFileSync(seal,expected,{flag:'wx'});
  const last = snapshot(recent);
  const restored = old===null ? last??saved : manual;
  if (old===null && prev?.manualHash && hash(restored)!==prev.manualHash)
    throw new Error('最近手写副本校验失败');
  if (last!==restored) atomicWrite(recent,restored,last);
  return {text:block+HISTORY+restored,autoHash:hash(block),archiveHash:expected,manualHash:hash(restored)};
}
export function readFollowupStatus(root) {
  try { return JSON.parse(snapshot(path.join(root,FOLLOWUP_STATE_REL))); }
  catch { return null; }
}
function stat(file) {
  try { const s=fs.statSync(file); return [s.size,s.mtimeMs,s.ctimeMs]; }
  catch (e) { return [e.code]; }
}
// 只读元数据，不在健康轮询中反复解析整份审计或记录明文。
export function fingerprint(root,tasks) {
  const dir = path.join(root,WORK_LEDGER_DIR);
  let ledger;
  try { ledger=fs.readdirSync(dir).filter(n=>n.endsWith('.json')).sort().map(n=>[n,stat(path.join(dir,n))]); }
  catch(e) { ledger=e.code; }
  const sources = [AUDIT_REL,...['投递','失败台账','待汇报'].map(n=>'记忆/运行时/'+n+'.json')];
  return hash(JSON.stringify([ledger,sources.map(n=>stat(path.join(root,n))),
    Array.isArray(tasks)?tasks.map(t=>t && [t.id,t.label,t.state,t.at,t.day,t.date,t.history]):'invalid']));
}
export function intact(root,prev) {
  if (!prev?.autoHash || !prev.dailyRel || !prev.recordRel) return false;
  try {
    const file = path.join(root,WORK_MEMORY_REL);
    const memory = parts(snapshot(file)??'');
    return hash(memory.auto)===prev.autoHash && hash(memory.manual)===prev.manualHash &&
      hash(snapshot(file+'.history-v1'))===prev.archiveHash && hash(snapshot(file+'.manual-latest'))===prev.manualHash &&
      [prev.dailyRel,prev.recordRel].every(f=>fs.statSync(path.join(root,f)).isFile());
  } catch { return false; }
}

const pendingSince = new Map();
export function checkFollowupHealth({wsRoot,now=Date.now(),tasks=[]}) {
  const root = path.resolve(wsRoot);
  const prev = readFollowupStatus(root);
  const file = path.join(root,'记忆','运行时','交接同步检查.json');
  let since = pendingSince.get(root);
  if (!since) try { since=Number(snapshot(file)); } catch {}
  // 日期单独切换会刷新，但仅仅跨过午夜不构成停更。
  const dirty = !intact(root,prev) || prev.input!==fingerprint(root,tasks) || !!prev.lastError;
  if (!dirty) {
    pendingSince.delete(root);
    if (since) try { fs.rmSync(file,{force:true}); } catch {}
    return {alert:false,since:null};
  }
  if (!since || since>now) {
    since=now;
    try { atomicWrite(file,String(now)); } catch { /* 只读盘仍保留进程内计时 */ }
  }
  pendingSince.set(root,since);
  const alert = now-since>=15*60000;
  return {alert,since,message:alert?'工作记忆超过 15 分钟未同步，请检查交接标记、备份和写入权限。':''};
}
