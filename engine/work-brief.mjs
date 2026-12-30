import { localDay } from './audit-digest.mjs';
import { cleanWorkText } from './work-ledger.mjs';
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

// 不能把来源不明的文字作为回执；缺少关键交付或把候选说成正式发布时，用同一份事实兜底。
export function guardBrief(raw,work) {
  const text = String(raw||'').trim();
  if (work.items.some(x=>!x.verified || x.result.includes('候选'))) return work.text;
  if (!cleanWorkText(text.replace(/\s+/g,' ')) || /看过|看了|点开|已阅|读过|已查收|正式上线/.test(text)) return work.text;
  const contradicts = /没(?:人|有[人谁])(?:看|读|点开)|未读|已读|尚未(?:查看|打开)|还没(?:看|点开)|工作记忆.{0,30}(?:停在|过期|没更新|陈旧|旧的)|(?:只有|仅有|仅是)例行任务|没有(?:任何)?(?:交付|产出|成果)|(?:[A-Z]:[\\/]|https?:\/\/|[\w.-]+@[\w.-]+\.)/i;
  if (!text || contradicts.test(text)) return work.text;
  if (!work.items.length && /上线|发布|部署|验收通过|已完成交付|全部完成|一切正常/.test(text)) return work.text;
  for (const item of work.items) {
    const version = item.project.match(/\d+\.\d+\.\d+/)?.[0];
    if (version && !text.includes(version)) return work.text;
    if (!text.includes(item.stage) || (!version && !text.includes(item.project))) return work.text;
    if (item.status!=='done' && !/受阻|未完成|待办|遗留|待处理|阻塞/.test(text)) return work.text;
    if (item.status==='done' && /部署失败|打包失败|未部署|没有部署|未打包/.test(text)) return work.text;
  }
  return [text,...work.required.filter(line=>!text.includes(line))].join('\n');
}
