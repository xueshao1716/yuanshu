const hour=3600000;
export function assessRuntime({now=Date.now(),admission,knowledge,cultivation,backup,dream,
    tasks,duties,stalls={count:0,maxMs:0},startedAt=now}) {
  const issues=[];
  const issue=(code,message)=>issues.push({code,message});
  if(!admission || admission.recoveryRequired) issue('admission',admission?
    '后台名额的原进程已退出，请核查占用记录。':'知识与培养共用的调度记录不可读，请检查文件，勿直接清空。');
  const jobs=Object.values(knowledge?.jobs||{});
  const queued=jobs.filter(x=>x.state==='queued');
  const lastCommit=jobs.reduce((n,x)=>x.state==='committed'?Math.max(n,Number(x.updatedAt)||0):n,0);
  const oldest=queued.reduce((n,x)=>Math.min(n,Number(x.createdAt)||now),now);
  const paused=!!knowledge?.policy.paused || knowledge?.policy.localEnabled===false;
  if(!knowledge) issue('knowledge','知识任务台账读取失败。');
  else if(!paused && queued.length && now-Math.max(oldest,lastCommit)>2*hour)
    issue('knowledge',`知识库有 ${queued.length} 条排队，超过两小时未入库，请核对预算和调度。`);
  if(!cultivation?.started || cultivation.lastError) issue('cultivation','培养调度未启动或最近一轮失败，请检查任务存储和后台名额。');
  const latest=(tasks||[]).filter(t=>t.state!=='paused').map(t=>t.history?.[0]).filter(x=>x?.trigger==='schedule');
  const unconfirmed=latest.filter(x=>x.delivery?.status==='unconfirmed').length;
  if(!tasks || unconfirmed) issue('schedule',tasks?`有 ${unconfirmed} 条定时执行缺少通知回执，请在任务中心核对。`:'定时引擎未启动。');
  if(!duties) issue('watch','值班引擎未启动。');
  const backupAt=+new Date(backup?.createdAt)||0;
  if(!backupAt || backup.complete===false || backup.missing || now-backupAt>7*24*hour)
    issue('backup','最近备份缺失、不完整或超过七天，请在数据保护里检查本机备份。');
  const status=now-Math.max(dream?.at||0,startedAt)>7*hour?'overdue':
    !dream?'waiting':!dream.ok?'error':dream.eligible===0?'needs-evidence':'ok';
  if(status==='error') issue('dream','做梦周期采集或执行失败，请检查最近一轮日志。');
  if(status==='overdue') issue('dream','超过七小时没有新的做梦周期记录，请检查调度和日志。');
  // 重启后可能读回上一次的摘要。提示随本次判定重算，不能覆盖后来的故障。
  const dreamReport={...dream,status};
  delete dreamReport.hint;
  if(status==='needs-evidence') dreamReport.hint='周期已完成，暂无可评分的技能样本。在「应用 → 进化引擎 → 真实任务验收」核对实际交付；合格时只勾选认可的成功调用技能，填写验收说明后点「标记合格」。未勾选技能只验收任务。';
  if(stalls.count>=3 || stalls.maxMs>=30000) issue('stall',`近期事件循环超过 5 秒的停顿有 ${stalls.count} 次，最长 ${stalls.maxMs}ms。`);
  return {at:now,issues,admission:admission?.state||'unavailable',
    knowledge:{queued:queued.length,paused,lastCommit},cultivation,
    schedule:{unconfirmed,active:tasks?.filter(t=>t.state==='active').length},
    watch:{active:duties?.filter(t=>t.state==='active').length,deferred:duties?.reduce((n,w)=>n+(w.pendingDeferred||0),0)},
    backupAt,stalls,dream:dreamReport};
}
