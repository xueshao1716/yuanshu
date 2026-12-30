import { localDay } from './audit-digest.mjs';
import { readWorkDay, shiftDay, todaySchedule, workLines } from './work-day.mjs';

// 历史成果按当日截点回放，未结则以晨报生成时的状态为准。
export function workBrief(root,{now=Date.now(),tasks,morning=false,audit=''}={}) {
  now = Number(now);
  const today = localDay(now);
  const day = morning ? shiftDay(today,-1) : today;
  const view = readWorkDay(root,{day,now,tasks});
  const lines = [(morning?'昨日进展 · ':'今日进展 · ')+day];
  if (morning) {
    const current = readWorkDay(root,{day:today,now,tasks});
    const updated = new Set(current.items.map(x=>x.id));
    view.items = view.items.filter(x=>x.status==='done'||!updated.has(x.id));
    // 更新当天的未结状态仍要显示真实日期，不能算成昨天的成果。
    view.carry = [...current.carry.filter(x=>localDay(x.at)<day),
      ...current.items.filter(x=>x.status!=='done')];
    view.failures = view.failures.filter(f=>!(current.closed?.get(f.id)>=f.at));
    view.reports = current.reports;
    view.warnings = [...new Set([...view.warnings,...current.warnings])];
  }
  lines.push(...workLines(view,{includeLast:false,audit}));
  if (morning) {
    const schedule = todaySchedule(tasks,now);
    lines.push('今日安排 · '+today+'：'+(schedule.join('；')||'暂未查到已排定的例行任务'));
  }
  const items = [...view.items,...view.carry];
  const highlights = lines.slice(1,1+view.items.length+view.carry.length+(view.items.length?0:1));
  const required = lines.filter(s=>/^(?:今日安排|资料限制|遗留|失败记录)/.test(s));
  const notice = [...highlights,...required.filter(s=>!highlights.includes(s))];
  return {text:lines.join('\n'),items,highlights,required,notice,morning,day,
    pending:items.some(x=>x.status!=='done'),incomplete:view.warnings.length>0};
}

// 只接受可逐行回溯到事实的排版。用允许的格式做校验，避免穷举“已读”的同义说法。
export function guardBrief(raw,work) {
  const text = String(raw||'').trim();
  if (!text || text.length > work.text.length * 2 + 128) return work.text;
  const lines = text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const facts = work.text.split('\n');
  if (lines.length !== facts.length) return work.text;
  const matches = lines.every((line,i) => line === facts[i] ||
    line.replace(/^(?:#{1,4}|[-*•]|\d{1,3}[.)、]) +/u,'') === facts[i]);
  return matches ? text : work.text;
}
