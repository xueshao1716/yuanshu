// 所有入口只读取白名单摘要。不要把原始投递、错误、任务提示和命令带入汇报。
import fs from 'node:fs';
import path from 'node:path';
import { localDay } from './audit-digest.mjs';
import { cleanWorkText, readWorkLedger } from './work-ledger.mjs';
import { reportAcked, REPORT_FILE } from './job-state.mjs';

export function shiftDay(day, n) {
  const [y,m,d] = day.split('-').map(Number);
  return localDay(new Date(y,m-1,d+n));
}
function rows(root, file, warnings, name) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
    if (!Array.isArray(data?.items)) throw new Error();
    const valid = data.items.filter(r=>r?.id && Number.isFinite(r.at));
    if (valid.length !== data.items.length) warnings.push(name+'部分记录损坏');
    return valid;
  } catch (e) {
    warnings.push(name+(e.code==='ENOENT'?'缺失':'损坏或不可读'));
    return [];
  }
}
function latest(items, now) {
  const byId = new Map();
  for (const r of items) {
    if (r.at > now) continue;
    const old = byId.get(r.id);
    if (!old || (old.updatedAt||old.at) < (r.updatedAt||r.at)) byId.set(r.id,r);
  }
  return [...byId.values()];
}

const labelOf = t => cleanWorkText(t?.label) || '未命名任务';
function routines(tasks,day,now,warnings) {
  if (!Array.isArray(tasks)) { warnings.push('例行任务记录缺失'); return []; }
  const runs = [];
  for (const task of tasks) {
    if (!Array.isArray(task?.history)) { warnings.push('例行任务历史不可核实'); continue; }
    for (const r of task.history) {
      if (!r?.startedAt || !localDay(r.startedAt)) { warnings.push('例行任务历史损坏'); continue; }
      if (localDay(r.startedAt)!==day || r.startedAt>now) continue;
      const result = r.status==='ok'?'执行成功': ['error','missed','interrupted'].includes(r.status)?'执行未成功':'执行结果待核实';
      const delivery = r.delivery?.status==='sent'?'渠道已发送':r.delivery?.status==='failed'?'渠道发送失败':'无发送确认';
      runs.push({label:labelOf(task),result,delivery,at:r.startedAt});
    }
  }
  return runs;
}
export function readWorkDay(root,{day,now=Date.now(),tasks}={}) {
  let ledger;
  try { ledger = readWorkLedger(root,{day,now,includeClosed:true}); }
  catch { ledger = {items:[],carry:[],last:null,warnings:['工作台账不可读']}; }
  const warnings = [...ledger.warnings];
  const reports = latest(rows(root, REPORT_FILE, warnings,'待汇报记录'),now)
    .filter(r=>r.kind!=='proactive' && !/没人看|没人点开/.test(r.label))
    .filter(r=>localDay(r.updatedAt||r.at)===day || !reportAcked(r))
    .map(r=>({id:r.id,acked:reportAcked(r),at:r.updatedAt||r.at}));
  const closed = ledger.closed || new Map();
  const failures = latest(rows(root,'记忆/运行时/失败台账.json',warnings,'失败台账'),now)
    .filter(r=>!r.resolvedAt && !['resolved','done'].includes(r.status) && !(closed.get(r.id)>=r.at))
    .filter(r=>localDay(r.at)===day || r.status==='blocked' || r.status==='open')
    .map(r=>({id:r.id,at:r.at,area:cleanWorkText(r.area)||'未标注领域'}));
  const runs = routines(tasks,day,now,warnings);
  return {...ledger,day,runs,reports,failures,warnings:[...new Set(warnings)]};
}

function describe(item) {
  const tag = item.verified?'已核验':item.source==='据通报'?'据通报，待核验':'待核验';
  const fields = [['依据',item.evidence],['决定',item.decision],['理由',item.reason],['阻塞',item.blocker],['下一步',item.next]];
  return '【'+tag+'】'+item.project+' · '+item.stage+'：'+item.result+
    (item.status==='done'?'':item.status==='blocked'?'（受阻）':'（未完成）')+
    fields.filter(([,v])=>v).map(([k,v])=>'；'+k+'：'+v).join('');
}

export function workLines(view,{audit='',includeLast=true}={}) {
  const {items,carry,last,runs,reports,failures,warnings,day} = view;
  const lines = [...items].sort((a,b)=>Number(b.verified)-Number(a.verified)).map(describe);
  if (!items.length) lines.push(day+' 未查到可列出的交付记录。');
  if (!items.length && includeLast && last && !carry.some(x=>x.id===last.id))
    lines.push('上次进展（'+localDay(last.at)+'）：'+describe(last));
  for (const r of carry) lines.push('遗留（'+localDay(r.at)+'）：'+describe(r));
  if (failures.length) lines.push('失败记录（后续结果待核实，不等于仍未解决）：'+failures.slice(0,5).map(r=>localDay(r.at)+' '+r.area).join('、'));
  if (runs.length) lines.push('例行任务：'+runs.map(r=>r.label+' '+r.result+'，'+r.delivery).join('；'));
  if (reports.length) {
    const pending = reports.filter(r=>!r.acked);
    lines.push('内部汇报：已汇报 '+(reports.length-pending.length)+' 项，待内部汇报 '+pending.length+' 项。阅读状态未知。');
  }
  if (audit) lines.push(audit);
  if (warnings.length) lines.push('资料限制：'+warnings.join('；')+'。');
  return lines;
}

export function todaySchedule(tasks,now) {
  const day = localDay(now), weekday = new Date(now).getDay() || 7;
  return (Array.isArray(tasks)?tasks:[]).filter(t=>t?.state==='active' && /^\d{1,2}:\d{2}$/.test(t.at) &&
    (t.type==='daily' || (t.type==='once' && t.date===day) || (t.type==='weekly' && t.day===weekday)))
    .map(t=>t.at+' '+labelOf(t)).sort();
}
