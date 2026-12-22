// engine/bounded-autonomy.mjs —— 3.0 有边界的自主工作
//
// 一个「自主项目」= 目标 + 步骤计划 + 有效授权（一起立项，缺授权不能立项）。
// 每一步执行前过闸：
//   · 离线（run.online=false / 调用方 online=false）→ 先拦住（blocked_offline），不执行；恢复在线后重新校验授权
//   · 授权过期/撤回/关闭、超过 deadline、超过时间预算 → waiting_partner（等伙伴延长/决定）
//   · 步数预算、费用预算 → waiting_partner（等伙伴放宽）
//   · 步骤声明的数据范围/动作不在授权里 → waiting_partner（等伙伴授权）
//   · 高风险动作（发布/合并/花钱/删除/对外发消息/改人格/宪法/凭据/隧道）→ 永远停下等伙伴逐次批准，不能写进授权绕过
// 伙伴决定：approve（批准高风险）/ extend（放宽预算、时限、数据范围或动作，需放宽到能通过闸）/ reject/stop。
// 真实 host worker 用 runManager + 会话逐步执行；状态落盘，重启不重放未完成的步骤（running 且有 runId 的只轮询原 run）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { atomicWriteText } from './atomic-io.mjs';

export const AUTONOMY_REL = path.join('记忆', '运行时', '自主工作.json');
export const AUTONOMY_DATA_SCOPES = Object.freeze(['memory', 'projects', 'sessions', 'files', 'network']);
export const AUTONOMY_NORMAL_ACTIONS = Object.freeze(['work', 'read', 'write', 'analyze', 'plan']);
export const AUTONOMY_HIGH_RISK_ACTIONS = Object.freeze(['publish', 'merge', 'spend', 'delete', 'message', 'persona', 'constitution', 'tunnel', 'credential']);
export const AUTONOMY_TERMINAL = Object.freeze(['completed', 'failed', 'cancelled']);
const TERMINAL = new Set(AUTONOMY_TERMINAL);
const MAX_EVENTS = 80;
const MAX_RUNS = 80;
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const iso = t => { const d = new Date(Number(t) || 0); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); };
const toMs = v => { if (v === null || v === undefined || v === '') return 0; const n = typeof v === 'number' ? v : Date.parse(String(v)); return Number.isFinite(n) ? Math.round(n) : NaN; };
const newId = p => `${p}_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
const hostActor = () => ({ kind: 'host', id: 'host', name: '这台电脑' });
const cleanActor = a => a ? { kind: a.kind === 'device' ? 'device' : 'host', id: String(a.id || a.kind || 'host').slice(0, 80), name: String(a.name || '').slice(0, 80) } : hostActor();

function inferStep(instruction) {
  const t = String(instruction || '');
  let action = 'work';
  if (/发布|上线|推送|对外|发到|群发|post\b|publish|deploy/i.test(t)) action = 'publish';
  else if (/删除|清空|移除|格式化|覆盖掉|drop\s+table|rm\s+-/i.test(t)) action = 'delete';
  else if (/合并|merge/i.test(t)) action = 'merge';
  else if (/支付|付款|花钱|购买|下单|充值|转账|spend|pay/i.test(t)) action = 'spend';
  else if (/发邮件|发送消息|发消息|私信|通知客户|联系客户/.test(t)) action = 'message';
  else if (/改人格|修改人格|人格定义|宪法/.test(t)) action = 'persona';
  else if (/隧道|内网穿透|tunnel/i.test(t)) action = 'tunnel';
  else if (/密码|密钥|api\s*key|token|凭据|授权文件/i.test(t)) action = 'credential';
  return { action, dataScopes: inferScopes(t) };
}
function inferScopes(t) {
  const out = [];
  if (/记忆/.test(t)) out.push('memory');
  if (/项目/.test(t)) out.push('projects');
  if (/会话|聊天记录|对话记录/.test(t)) out.push('sessions');
  if (/文件|素材|文档|简历|表格/.test(t)) out.push('files');
  if (/网络|搜索|网页|抓取|调研|网站|链接/.test(t)) out.push('network');
  return out;
}

export function classifyStep(input = {}) {
  const raw = typeof input === 'string' ? { instruction: input } : (input || {});
  const instruction = clip(raw.instruction ?? raw.text ?? raw.title ?? '', 4000);
  if (!instruction) throw bad('步骤内容不能为空');
  const inferred = inferStep(instruction);
  const explicitAction = raw.action !== undefined && raw.action !== null && String(raw.action).trim() ? clip(raw.action, 30).toLowerCase() : '';
  const action = explicitAction || inferred.action;
  const highRisk = raw.highRisk === true || AUTONOMY_HIGH_RISK_ACTIONS.includes(action);
  const scopes = Array.isArray(raw.dataScopes)
    ? [...new Set(raw.dataScopes.filter(s => AUTONOMY_DATA_SCOPES.includes(s)))]
    : inferred.dataScopes;
  const cost = raw.estimateCostCents;
  return {
    title: clip(raw.title, 60) || instruction.slice(0, 36),
    instruction, action, highRisk, dataScopes: scopes,
    estimateCostCents: Number.isFinite(Number(cost)) ? Math.max(1, Math.ceil(Number(cost))) : 1,
  };
}

/** 创建项目时的有效授权校验（过期/时间倒置/把高风险动作写进授权都会被拒）。 */
export function normalizeGrant(grant, { now = Date.now(), forCreate = false } = {}) {
  if (!grant || typeof grant !== 'object') throw bad('必须和目标一起提供有效授权（grant）');
  const g = { ...grant };
  const maxSteps = Number(g.maxSteps);
  if (!Number.isInteger(maxSteps) || maxSteps < 1 || maxSteps > 200) throw bad('授权 maxSteps 必须是 1–200 的整数');
  const maxCostCents = Number(g.maxCostCents ?? 0);
  if (!Number.isFinite(maxCostCents) || maxCostCents < 0 || maxCostCents > 1_000_000_000) throw bad('授权 maxCostCents 不合法');
  const timeLimitMs = Number(g.timeLimitMs);
  if (!Number.isFinite(timeLimitMs) || timeLimitMs < 1000 || timeLimitMs > 30 * 86400_000) throw bad('授权 timeLimitMs 不合法（1000ms–30 天）');
  if (!Array.isArray(g.dataScopes) || g.dataScopes.some(s => !AUTONOMY_DATA_SCOPES.includes(s))) throw bad(`授权 dataScopes 只能是：${AUTONOMY_DATA_SCOPES.join('/')}`);
  if (!Array.isArray(g.allowedActions)) throw bad('授权 allowedActions 必须是数组');
  if (g.allowedActions.some(a => AUTONOMY_HIGH_RISK_ACTIONS.includes(a))) throw bad('高风险动作不能写进授权；执行到高风险步骤时会停下来等伙伴逐次批准');
  if (g.allowedActions.some(a => !AUTONOMY_NORMAL_ACTIONS.includes(a))) throw bad(`授权 allowedActions 只能是：${AUTONOMY_NORMAL_ACTIONS.join('/')}`);
  const expiresAt = toMs(g.expiresAt);
  if (!Number.isFinite(expiresAt)) throw bad('授权缺少有效的 expiresAt（到期时间）');
  if (forCreate && expiresAt <= now) throw bad('授权已过期，不能立项；请给一个未来的到期时间');
  if (expiresAt <= now) throw bad('授权已过期，需要伙伴延长 expiresAt');
  const deadline = g.deadline ? toMs(g.deadline) : 0;
  if (!Number.isFinite(deadline)) throw bad('授权 deadline 不合法');
  if (forCreate && deadline && deadline <= now) throw bad('授权 deadline 已经过了，不能立项');
  if (deadline && deadline <= now) throw bad('deadline 已经过了，需要伙伴延长');
  return {
    version: 1,
    allowedActions: [...new Set(g.allowedActions)],
    dataScopes: [...new Set(g.dataScopes)],
    maxSteps, maxCostCents: Math.round(maxCostCents), timeLimitMs: Math.round(timeLimitMs),
    deadline, expiresAt, createdAt: forCreate ? now : (Number(g.createdAt) || now),
    ...(g.revokedAt ? { revokedAt: Number(g.revokedAt) } : {}), ...(g.closedAt ? { closedAt: Number(g.closedAt) } : {}),
    ...(g.note ? { note: clip(g.note, 200) } : {}),
    ...(g.extendedCount ? { extendedCount: Number(g.extendedCount) } : {}),
  };
}

const reserve = step => Math.max(1, Number(step?.estimateCostCents) || 0);
const stepView = s => ({ ...s, dataScopes: Array.isArray(s.dataScopes) ? [...s.dataScopes] : [] });

export function createAutonomyStore({ wsRoot, now = () => Date.now() } = {}) {
  const root = () => path.resolve(String(typeof wsRoot === 'function' ? wsRoot() : wsRoot || ''));
  const file = () => path.join(root(), AUTONOMY_REL);
  const nowMs = () => { const v = now(); return typeof v === 'number' ? v : new Date(v).getTime(); };
  const load = () => { try { const raw = JSON.parse(fs.readFileSync(file(), 'utf8')); return { runs: Array.isArray(raw?.runs) ? raw.runs : [] }; } catch (e) { if (e?.code === 'ENOENT') return { runs: [] }; throw bad('自主工作数据读取失败（原文件已保留）', 500); } };
  const save = state => {
    if (state.runs.length > MAX_RUNS) {
      let overflow = state.runs.length - MAX_RUNS;
      for (let i = 0; i < state.runs.length && overflow > 0; i++) { if (TERMINAL.has(state.runs[i].status) && !state.runs[i].steps.some(s => s.status === 'running')) { state.runs.splice(i, 1); i--; overflow--; } }
      if (overflow > 0) throw bad('进行中的项目过多，请先结束部分项目', 409);
    }
    fs.mkdirSync(path.dirname(file()), { recursive: true });
    atomicWriteText(file(), JSON.stringify({ version: 1, runs: state.runs }, null, 2));
  };
  const find = (state, id) => { const r = state.runs.find(x => x && x.id === String(id || '').trim()); if (!r) throw bad('自主项目不存在', 404); return r; };
  const ev = (run, type, text, by = null) => {
    run.events = Array.isArray(run.events) ? run.events : [];
    run.events.push({ at: nowMs(), type, text: clip(text, 240), ...(by ? { by: cleanActor(by) } : {}) });
    if (run.events.length > MAX_EVENTS) run.events = run.events.slice(-MAX_EVENTS);
  };
  const currentStep = run => (run.steps || []).find(s => s.status === 'pending' || s.status === 'running') || null;
  const view = run => ({ ...run, grant: { ...run.grant }, usage: { ...run.usage }, steps: (run.steps || []).map(stepView), waiting: run.waiting ? { ...run.waiting } : null, approvals: (run.approvals || []).map(a => ({ ...a })), extensions: (run.extensions || []).map(e => ({ ...e })), events: (run.events || []).slice(-30), remaining: remainingOf(run) });
  const remainingOf = (run) => {
    const t = nowMs(), g = run.grant || {}, u = run.usage || {};
    const step = currentStep(run);
    return {
      steps: Math.max(0, Number(g.maxSteps || 0) - Number(u.steps || 0)),
      costCents: Math.max(0, Number(g.maxCostCents || 0) - Number(u.costCents || 0)),
      timeMs: u.startedAt ? Math.max(0, Number(g.timeLimitMs || 0) - (t - Number(u.startedAt))) : Number(g.timeLimitMs || 0),
      deadlineMs: g.deadline ? Math.max(0, Number(g.deadline) - t) : null,
      expiresMs: Math.max(0, Number(g.expiresAt || 0) - t),
      nextStepCostCents: step ? reserve(step) : 0,
    };
  };

  /** 步骤闸门：离线→先拦住；无效/过期/超限/越范围/高风险→等伙伴；只有全过才 ok。 */
  function gate(run, step, { running = false, online = true, now: at = nowMs() } = {}) {
    if (run.online === false || online === false) return { ok: false, status: 'blocked_offline', waiting: { kind: 'offline', message: '离线：先拦住，不执行下一步；恢复在线后会重新校验授权，过期/撤回则继续拦住', stepId: step?.id || '', requestedAt: at }, by: 'gate' };
    const g = run.grant;
    if (!g || typeof g !== 'object' || !Number.isFinite(Number(g.expiresAt))) return { ok: false, status: 'waiting_partner', waiting: { kind: 'auth_unavailable', message: '授权无法核验；已停下等伙伴', stepId: step?.id || '', requestedAt: at } };
    if (g.revokedAt) return { ok: false, status: 'cancelled', waiting: { kind: 'revoked', message: '授权已被撤回/叫停，不再执行', stepId: step?.id || '', requestedAt: at }, by: 'gate' };
    if (g.closedAt) return { ok: false, status: 'waiting_partner', waiting: { kind: 'revoked', message: '授权已关闭，需要伙伴重新立项或授权', stepId: step?.id || '', requestedAt: at } };
    if (at >= Number(g.expiresAt)) return { ok: false, status: 'waiting_partner', waiting: { kind: 'expired', message: `授权已过期（${iso(g.expiresAt)}），停下等伙伴延长`, stepId: step?.id || '', requestedAt: at, expiresAt: g.expiresAt } };
    if (g.deadline && at >= Number(g.deadline)) return { ok: false, status: 'waiting_partner', waiting: { kind: 'deadline', message: `已到时限（deadline ${iso(g.deadline)}），停下等伙伴决定`, stepId: step?.id || '', requestedAt: at, deadline: g.deadline } };
    if (run.usage?.startedAt && at - Number(run.usage.startedAt) >= Number(g.timeLimitMs || 0)) return { ok: false, status: 'waiting_partner', waiting: { kind: 'time_limit', message: `已用完时间预算（${Math.round(Number(g.timeLimitMs) / 60000)} 分钟），停下等伙伴延长`, stepId: step?.id || '', requestedAt: at, timeLimitMs: g.timeLimitMs } };
    // 运行中不再扣本步预留或重复消耗一次性批准。
    if (running) {
      if (step.reportedUsd != null && run.usage.costCents >= g.maxCostCents &&
          step.reportedUsd * 100 >= reserve(step) - 1e-9) {
        return { ok: false, waiting: { kind: 'budget', message: '模型回报费用已达到预算' } };
      }
      return { ok: true };
    }
    if (Number(run.usage?.steps || 0) >= Number(g.maxSteps || 0)) return { ok: false, status: 'waiting_partner', waiting: { kind: 'budget', message: `步数预算已用完（${run.usage.steps}/${g.maxSteps}），停下等伙伴放宽`, stepId: step?.id || '', requestedAt: at, budget: 'steps', used: run.usage.steps, limit: g.maxSteps } };
    const needCost = Number(run.usage?.costCents || 0) + (step ? reserve(step) : 0);
    if (needCost > Number(g.maxCostCents || 0)) return { ok: false, status: 'waiting_partner', waiting: { kind: 'budget', message: `下一步预计花费 ${reserve(step)} 美分，会超过费用预算（已用 ${run.usage?.costCents || 0}/${g.maxCostCents} 美分），停下等伙伴放宽`, stepId: step?.id || '', requestedAt: at, budget: 'cost', used: run.usage?.costCents || 0, limit: g.maxCostCents, needed: needCost } };
    if (step) {
      const missing = (step.dataScopes || []).filter(s => !(g.dataScopes || []).includes(s));
      if (missing.length) return { ok: false, status: 'waiting_partner', waiting: { kind: 'data_scope', message: `下一步需要数据范围 ${missing.join('、')}，不在授权里；停下等伙伴授权`, stepId: step.id, requestedAt: at, requiredScopes: missing } };
      const high = step.highRisk || AUTONOMY_HIGH_RISK_ACTIONS.includes(step.action);
      if (high) {
        const approved = (run.approvals || []).some(a => a.stepId === step.id && a.action === step.action && !a.usedAt);
        if (!approved) return { ok: false, status: 'waiting_partner', waiting: { kind: 'high_risk', message: `高风险动作「${step.action}」需要伙伴逐次批准，已停下等待`, stepId: step.id, requestedAt: at, action: step.action, instruction: step.instruction, title: step.title } };
      } else if (!(g.allowedActions || []).includes(step.action)) {
        return { ok: false, status: 'waiting_partner', waiting: { kind: 'action_scope', message: `动作「${step.action}」不在授权 allowedActions 里，停下等伙伴授权`, stepId: step.id, requestedAt: at, requiredAction: step.action } };
      }
    }
    return { ok: true };
  }

  function applyGate(run, step, res, at) {
    if (res.ok) return;
    const w = res.waiting;
    const prevKind = run.waiting?.kind;
    run.status = res.status;
    run.waiting = w;
    run.updatedAt = at;
    if (prevKind !== w.kind || run.waiting?.stepId !== w.stepId) ev(run, res.status === 'blocked_offline' ? 'blocked_offline' : 'waiting_partner', w.message);
  }

  function createRun(input = {}, { actor = null } = {}) {
    const at = nowMs();
    const title = clip(input.title, 100);
    const objective = clip(input.objective, 4000);
    if (!title) throw bad('自主项目需要标题');
    if (!objective) throw bad('自主项目需要目标说明');
    const rawSteps = Array.isArray(input.steps) && input.steps.length ? input.steps : [objective];
    const steps = rawSteps.slice(0, 50).map((s, i) => { const c = classifyStep(typeof s === 'string' ? { instruction: s } : s); return { id: newId('st'), index: i, ...c, status: 'pending', createdAt: at, startedAt: 0, finishedAt: 0, runId: '', resultPreview: '', error: '' }; });
    const grant = normalizeGrant(input.grant, { now: at, forCreate: true });
    const run = {
      id: newId('au'), title, objective, status: 'queued', online: true, grant,
      usage: { steps: 0, costCents: 0, startedAt: 0 }, steps, waiting: null, approvals: [], extensions: [],
      sessionId: '', createdAt: at, updatedAt: at, finishedAt: 0, error: '', events: [],
    };
    ev(run, 'created', `立项：目标 + 有效授权一起登记（${steps.length} 步；步数 ${grant.maxSteps}；费用 ${grant.maxCostCents} 美分；时限 ${Math.round(grant.timeLimitMs / 60000)} 分钟；数据范围 ${grant.dataScopes.join('/') || '无'}）`, actor || hostActor());
    const state = load(); state.runs.push(run); save(state);
    return view(run);
  }
  function getRun(id) { return view(find(load(), id)); }
  function listRuns({ limit = 30 } = {}) {
    const st = load();
    return st.runs.slice().sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0)).slice(0, Math.max(1, Math.min(100, Number(limit) || 30))).map(view);
  }
  function workerSnapshot() { return load().runs.map(r => JSON.parse(JSON.stringify(r))); }

  /** 闸门通过后开始一步：先扣步数/费用预算（预留），再交给执行端；被拦住则不扣、不执行。 */
  function beginStep(id, stepId = null, { online = true } = {}) {
    const at = nowMs();
    const state = load(), run = find(state, id);
    if (run.status === 'stopping' || TERMINAL.has(run.status)) return { ok: false, terminal: true, run: view(run) };
    const step = stepId ? (run.steps || []).find(s => s.id === stepId) : currentStep(run);
    if (!step) return { ok: false, empty: true, run: view(run) };
    if (step.status !== 'pending' || run.steps.some(s => s.status === 'running')) return { ok: false, already: true, run: view(run) };
    const res = gate(run, step, { online, now: at });
    if (!res.ok) {
      const prev = `${run.status}:${run.waiting?.kind || ''}:${run.waiting?.stepId || ''}`;
      applyGate(run, step, res, at);
      if (res.status === 'cancelled') { run.finishedAt = at; run.grant.revokedAt = run.grant.revokedAt || at; step.status = 'cancelled'; }
      save(state);
      return { ok: false, status: run.status, waiting: run.waiting ? { ...run.waiting } : null, changed: prev !== `${run.status}:${run.waiting?.kind || ''}:${run.waiting?.stepId || ''}`, run: view(run) };
    }
    // 通过全部闸门：清掉离线等待，正式扣预算
    step.status = 'running'; step.startedAt = at; step.runId = ''; step.error = '';
    run.status = 'running'; run.waiting = null; run.updatedAt = at;
    run.usage = run.usage || { steps: 0, costCents: 0, startedAt: 0 };
    run.usage.steps = Number(run.usage.steps || 0) + 1;
    run.usage.costCents = Number(run.usage.costCents || 0) + reserve(step);
    if (!run.usage.startedAt) run.usage.startedAt = at;
    const appr = (run.approvals || []).find(a => a.stepId === step.id && a.action === step.action && !a.usedAt);
    if (appr) appr.usedAt = at;
    ev(run, 'step_started', `开始第 ${step.index + 1} 步「${step.title}」（动作 ${step.action}${step.highRisk ? ' · 高风险已批准本次' : ''}）`, null);
    save(state);
    return { ok: true, run: view(run), step: stepView(step) };
  }
  function attachStepRun(id, stepId, runId, { sessionId = '' } = {}) {
    const state = load(), run = find(state, id);
    const step = (run.steps || []).find(s => s.id === stepId);
    if (!step) throw bad('步骤不存在', 404);
    const rid = clip(runId, 200); if (!rid) throw bad('缺少 runId');
    if (step.runId && step.runId !== rid) throw bad('该步骤已关联另一条运行，拒绝重复启动', 409);
    step.runId = rid; if (sessionId) run.sessionId = clip(sessionId, 200);
    run.sessionId = run.sessionId || clip(sessionId, 200);
    run.updatedAt = nowMs(); save(state); return view(run);
  }
  function setSession(id, sessionId) {
    const state = load(), run = find(state, id); const sid = clip(sessionId, 200); if (!sid) return view(run);
    if (!run.sessionId) { run.sessionId = sid; run.updatedAt = nowMs(); save(state); }
    return view(run);
  }
  function finishStep(id, stepId, { ok = true, resultPreview = '', error = '' } = {}) {
    const at = nowMs();
    const state = load(), run = find(state, id);
    const step = (run.steps || []).find(s => s.id === stepId);
    if (!step) throw bad('步骤不存在', 404);
    if (step.status !== 'running' || step.stopRequested || TERMINAL.has(run.status)) return view(run);
    step.finishedAt = at; step.status = ok ? 'done' : 'failed'; step.error = ok ? '' : clip(error || '执行失败', 300);
    if (ok) step.resultPreview = clip(resultPreview, 1200);
    run.updatedAt = at;
    if (!ok) {
      run.status = 'failed'; run.finishedAt = at; run.error = clip(error || '执行失败', 300); run.waiting = null;
      run.grant.closedAt = run.grant.closedAt || at;
      ev(run, 'failed', `第 ${step.index + 1} 步执行失败：${run.error}`);
    } else {
      ev(run, 'step_done', `第 ${step.index + 1} 步完成「${step.title}」`);
      const next = (run.steps || []).find(s => s.status === 'pending');
      if (run.online === false) { run.status = 'blocked_offline'; run.waiting = { kind: 'offline', message: '离线：先拦住，不执行下一步；恢复在线后会重新校验授权', stepId: next?.id || '', requestedAt: at }; }
      else if (next) { run.status = 'queued'; run.waiting = null; }
      else { run.status = 'completed'; run.finishedAt = at; run.waiting = null; run.grant.closedAt = run.grant.closedAt || at; ev(run, 'completed', '全部步骤完成，授权随之关闭'); }
    }
    save(state); return view(run);
  }

  /** 伙伴决定：high_risk→approve/reject；预算/时间/数据范围/动作/过期→extend(需放宽到能通过闸)或 reject。 */
  function partnerDecision(id, input = {}, { actor = null } = {}) {
    const at = nowMs();
    const decision = String(input.decision || '').trim();
    if (!['approve', 'reject', 'extend'].includes(decision)) throw bad('decision 只支持 approve / reject / extend');
    const state = load(), run = find(state, id);
    if (TERMINAL.has(run.status)) throw bad('项目已结束，不能继续决定', 409);
    const waiting = run.waiting;
    if (!waiting) throw bad('当前没有等待伙伴决定的事项', 409);
    const who = cleanActor(actor);
    if (decision === 'reject') {
      run.status = 'cancelled'; run.finishedAt = at; run.error = clip(input.note, 200) || '伙伴拒绝了继续执行'; run.waiting = null;
      run.grant.revokedAt = run.grant.revokedAt || at; run.grant.closedAt = run.grant.closedAt || at;
      for (const s of run.steps || []) if (s.status === 'pending') s.status = 'cancelled';
      ev(run, 'rejected', `伙伴拒绝：${run.error}`, who); save(state); return view(run);
    }
    if (waiting.kind === 'offline') throw bad('离线拦住请用「恢复在线」；不需要伙伴批准', 409);
    if (waiting.kind === 'revoked') throw bad('授权已撤回/关闭，不能恢复；请重新立项授权', 409);
    if (waiting.kind === 'high_risk') {
      if (decision !== 'approve') throw bad('高风险动作需要 approve 或 reject，不能用 extend 绕过', 400);
      const step = (run.steps || []).find(s => s.id === waiting.stepId);
      if (!step) throw bad('等待批准的步骤不存在', 409);
      run.approvals = run.approvals || [];
      run.approvals.push({ stepId: step.id, action: waiting.action || step.action, at, by: who, note: clip(input.note, 200) || '', usedAt: 0 });
      run.waiting = run.online === false ? { kind: 'offline', message: '离线：先拦住，不执行下一步', stepId: step.id, requestedAt: at } : null;
      run.status = run.online === false ? 'blocked_offline' : 'queued';
      run.updatedAt = at; ev(run, 'approved', `伙伴批准高风险动作「${waiting.action || step.action}」（仅限本步骤本次）`, who); save(state); return view(run);
    }
    // 其余等待项：必须 extend，且放宽后要能通过同一闸门（不会表面上批准但下一步仍然被拦）
    if (waiting.kind === 'auth_unavailable') throw bad('授权无法核验，不能在线放宽；请检查数据后重新立项', 409);
    if (decision !== 'extend') throw bad('这一项需要 extend 并明确放宽授权边界（或 reject）', 400);
    const patch = input.grantPatch && typeof input.grantPatch === 'object' ? input.grantPatch : null;
    if (!patch || !Object.keys(patch).length) throw bad('extend 需要 grantPatch（可以放宽的字段：maxSteps/maxCostCents/timeLimitMs/deadline/expiresAt/dataScopes/allowedActions）', 400);
    const allowed = ['maxSteps', 'maxCostCents', 'timeLimitMs', 'deadline', 'expiresAt', 'dataScopes', 'allowedActions'];
    const cleanPatch = {}; for (const k of allowed) if (patch[k] !== undefined) cleanPatch[k] = patch[k];
    if (!Object.keys(cleanPatch).length) throw bad('grantPatch 没有可放宽的字段', 400);
    if (cleanPatch.expiresAt !== undefined && Number(cleanPatch.expiresAt) <= Number(run.grant.expiresAt || 0)) throw bad('expiresAt 只能延长，不能缩短', 400);
    if (cleanPatch.deadline !== undefined && run.grant.deadline && Number(cleanPatch.deadline) > 0 && Number(cleanPatch.deadline) <= Number(run.grant.deadline)) throw bad('deadline 只能延长，不能缩短', 400);
    if (cleanPatch.maxSteps !== undefined && Number(cleanPatch.maxSteps) < Number(run.usage?.steps || 0)) throw bad('maxSteps 不能小于已用步数', 400);
    if (cleanPatch.maxCostCents !== undefined && Number(cleanPatch.maxCostCents) < Number(run.usage?.costCents || 0)) throw bad('maxCostCents 不能小于已用费用', 400);
    let nextGrant;
    try { nextGrant = normalizeGrant({ ...run.grant, ...cleanPatch }, { now: at, forCreate: false }); } catch (e) { throw bad(e.message, 400); }
    nextGrant.extendedCount = Number(run.grant.extendedCount || 0) + 1;
    const step = currentStep(run) || (run.steps || []).find(s => s.id === waiting.stepId) || null;
    const probe = { ...run, grant: nextGrant, online: run.online !== false };
    const res = gate(probe, step, { online: true, now: at });
    if (!res.ok) throw bad(`放宽后仍然被拦住（${res.waiting.kind}）：${res.waiting.message}`, 409);
    run.grant = nextGrant;
    run.extensions = run.extensions || [];
    run.extensions.push({ at, waitingKind: waiting.kind, patch: cleanPatch, by: who, note: clip(input.note, 200) || '' });
    run.waiting = run.online === false ? { kind: 'offline', message: '离线：先拦住，不执行下一步', stepId: step?.id || '', requestedAt: at } : null;
    run.status = run.online === false ? 'blocked_offline' : 'queued';
    run.updatedAt = at;
    ev(run, 'extended', `伙伴放宽授权（${waiting.kind}）：${Object.keys(cleanPatch).join('、')}${input.note ? `；${clip(input.note, 120)}` : ''}`, who);
    save(state); return view(run);
  }

  function controlRun(id, action, { actor = null, reason = '' } = {}) {
    const at = nowMs(), act = String(action || '').trim();
    const state = load(), run = find(state, id), who = cleanActor(actor);
    if (!['online', 'offline', 'stop'].includes(act)) throw bad('action 只支持 online / offline / stop');
    if (run.status === 'stopping' || TERMINAL.has(run.status)) return view(run);
    if (act === 'offline') {
      run.online = false;
      if (!TERMINAL.has(run.status)) { run.status = 'blocked_offline'; run.waiting = { kind: 'offline', message: '离线：先拦住，不执行下一步；恢复在线后重新校验授权', stepId: currentStep(run)?.id || '', requestedAt: at }; }
      run.updatedAt = at; ev(run, 'offline', '标记离线：先拦住，不执行下一步', who); save(state); return view(run);
    }
    if (act === 'online') {
      run.online = true;
      if (run.waiting?.kind === 'offline') { run.waiting = null; if (!TERMINAL.has(run.status)) run.status = 'queued'; }
      run.updatedAt = at; ev(run, 'online', '恢复在线：下一步前会重新校验授权（过期/撤回/超限则继续拦住）', who); save(state); return view(run);
    }
    // stop：伙伴叫停立即生效（不等执行端）；正在跑的 run 由 worker 停掉
    if (!TERMINAL.has(run.status)) {
      const pendingAck = run.steps.some(s => s.status === 'running' && s.runId);
      run.status = pendingAck ? 'stopping' : 'cancelled';
      run.finishedAt = pendingAck ? 0 : at;
      run.error = clip(reason || run.error || '伙伴已撤回授权', 200); run.waiting = null;
      run.grant.revokedAt = run.grant.revokedAt || at; run.grant.closedAt = run.grant.closedAt || at;
      for (const s of run.steps || []) { if (s.status === 'pending') s.status = 'cancelled'; if (s.status === 'running') s.stopRequested = true; }
      ev(run, pendingAck ? 'stop_requested' : 'stopped', reason || '伙伴停止：授权撤回，不再派发', who);
    }
    run.updatedAt = at; save(state); return view(run);
  }

  function recordUsage(id, stepId, usd) {
    if (!Number.isFinite(usd) || usd < 0) return;
    const state = load(), run = find(state, id);
    const step = run.steps.find(s => s.id === stepId);
    if (step?.status !== 'running') return;
    // 先合计每轮美元报价，最后向上取整；预留只抵一次。
    const charged = () => Math.max(reserve(step), Math.ceil((step.reportedUsd || 0) * 100 - 1e-9));
    const before = charged();
    step.reportedUsd = (step.reportedUsd || 0) + usd;
    run.usage.costCents += charged() - before;
    run.updatedAt = nowMs();
    save(state);
  }
  function markStepStopped(id, stepId, reason = '已停止') {
    const state = load(), run = find(state, id); const step = (run.steps || []).find(s => s.id === stepId);
    if (step && step.status === 'running') { step.status = 'cancelled'; step.finishedAt = nowMs(); step.error = clip(reason, 200); }
    if (run.status === 'stopping') {
      run.status = 'cancelled';
      run.finishedAt = nowMs();
      ev(run, 'stopped', '执行端已结束，授权关闭');
    }
    run.updatedAt = nowMs(); save(state); return view(run);
  }
  function failStepByRunner(id, stepId, error) {
    const state = load(), run = find(state, id); const step = (run.steps || []).find(s => s.id === stepId);
    if (step?.stopRequested || TERMINAL.has(run.status)) return markStepStopped(id, stepId, run.error);
    if (step && step.status === 'running') { step.status = 'failed'; step.finishedAt = nowMs(); step.error = clip(error, 300); }
    run.status = 'failed'; run.finishedAt = nowMs(); run.waiting = null; run.error = clip(error || '执行失败', 300);
    ev(run, 'failed', run.error); run.updatedAt = nowMs(); save(state); return view(run);
  }

  return {
    createRun, getRun, listRuns, beginStep, attachStepRun, setSession, finishStep, partnerDecision, controlRun,
    recordUsage, markStepStopped, failStepByRunner, gate, workerSnapshot, root, file: () => file(),
  };
}

// ── host worker：逐步执行；每步前过闸，执行失败/取消/离线都停下 ─────────────
function stepPrompt(run, step) {
  const done = (run.steps || []).filter(s => s.status === 'done' && s.resultPreview).slice(-3).map(s => `- ${s.title}：${s.resultPreview.slice(0, 240)}`).join('\n');
  const g = run.grant || {};
  return [
    `【有边界的自主工作】项目「${run.title}」`,
    `总目标：${run.objective}`,
    `当前是计划里的第 ${step.index + 1} 步：${step.instruction}`,
    `本次授权边界：数据范围 ${g.dataScopes?.join('/') || '无'}；允许动作 ${g.allowedActions?.join('/') || '无'}；剩余步数 ${Math.max(0, Number(g.maxSteps) - Number(run.usage?.steps || 0))}；剩余费用预算 ${Math.max(0, Number(g.maxCostCents) - Number(run.usage?.costCents || 0))} 美分。`,
    ...(step.highRisk ? [`本步骤包含高风险动作「${step.action}」，伙伴已逐次明确批准本次执行。`] : []),
    done ? `之前步骤的结果：\n${done}` : '',
    '只完成当前这一步；不要擅自扩大数据范围、花费、发布、删除或做其他高风险动作。若发现需要越界，请停下并说明需要什么授权。',
  ].filter(Boolean).join('\n');
}

export function createAutonomyHostRunner({ store, manager, createSession, getModel = () => null, now = () => Date.now() } = {}) {
  if (!store || !manager || typeof manager.create !== 'function' || typeof manager.get !== 'function' || typeof createSession !== 'function') throw new Error('createAutonomyHostRunner 需要 store / manager / createSession');
  const TERMINAL_RUN = new Set(['completed', 'failed', 'stopped', 'interrupted']);
  const modelString = () => { try { const m = getModel(); return m ? `${m.provider}/${m.id}` : undefined; } catch { return undefined; } };
  const deltas = (runId) => {
    try {
      if (typeof manager.readAfter !== 'function') return '';
      const events = manager.readAfter(runId, 0) || [];
      return events.filter(e => e?.type === 'delta' && typeof e?.data?.text === 'string').map(e => e.data.text).join('').slice(-1200);
    } catch { return ''; }
  };
  const watches = new Map();
  function clearWatch(rid) {
    const w = watches.get(rid);
    if (!w) return;
    clearTimeout(w.timer);
    w.unsubscribe?.();
    watches.delete(rid);
  }
  function stopIfNeeded(run, step) {
    let r = step.runId ? manager.get(step.runId) : null;
    const completed = r?.status === 'completed' ? Date.parse(r.completedAt) : NaN;
    const verdict = store.gate(run, step, {
      running: true, now: completed >= step.startedAt ? completed : undefined,
    });
    if (verdict.ok && !step.stopRequested && !TERMINAL.has(run.status)) return false;
    const reason = run.error || ({
      expired: '授权已过期', deadline: '已到截止时间', time_limit: '时间预算已用完',
      offline: '运行中离线', budget: '模型回报费用已达到预算',
    }[verdict.waiting?.kind] || '授权已失效') + '，请核对本步结果后重新立项';
    if (!step.stopRequested) store.controlRun(run.id, 'stop', { reason, actor: hostActor() });
    if (step.runId) {
      if (!r) return true;
      if (!TERMINAL_RUN.has(r.status) && r.status !== 'stopping') {
        manager.stop(step.runId);
        r = manager.get(step.runId);
      }
      if (!TERMINAL_RUN.has(r?.status)) return true;
      clearWatch(step.runId);
    }
    store.markStepStopped(run.id, step.id, reason);
    return true;
  }
  // 独立于轮询：其他项目等待创建会话时也能按时请求中断。
  function watch(run, step) {
    const rid = step.runId;
    if (watches.has(rid)) return;
    const check = () => {
      const latest = store.getRun(run.id);
      const current = latest.steps.find(s => s.id === step.id);
      if (current?.status !== 'running') { clearWatch(rid); return; }
      if (stopIfNeeded(latest, current)) return;
      if (TERMINAL_RUN.has(manager.get(rid)?.status)) { clearWatch(rid); return; }
      arm(latest);
    };
    const handle = {};
    function arm(latest) {
      clearTimeout(handle.timer);
      const left = latest.remaining;
      const delay = Math.min(left.timeMs, left.expiresMs, left.deadlineMs ?? Infinity, 2147483647);
      handle.timer = setTimeout(() => { try { check(); } catch { /* 下轮重查 */ } }, Math.max(1, delay));
      handle.timer.unref?.();
    }
    handle.unsubscribe = manager.subscribe?.(rid, e => {
      if (e.type !== 'usage') return;
      store.recordUsage(run.id, step.id, e.data?.cost);
      check();
    });
    watches.set(rid, handle);
    arm(run);
  }
  let active = null;
  async function tick() {
    if (active) {
      // 只处理已派发任务的撤回和时限，不重复创建运行。
      for (const run of store.workerSnapshot()) {
        const current = run.steps.find(s => s.status === 'running' && s.runId);
        if (current) stopIfNeeded(run, current);
      }
      return active;
    }
    active = (async () => {
      const runs = store.workerSnapshot().filter(r => !TERMINAL.has(r.status) || (r.status === 'cancelled' && (r.steps || []).some(s => s.status === 'running' && s.runId)));
      for (const snapshot of runs) {
        try {
          const run = store.getRun(snapshot.id);
          if (run.waiting && run.waiting.kind !== 'offline') continue;
          const step = (run.steps || []).find(s => s.status === 'pending' || s.status === 'running') || null;
          if (!step) {
            // 理论由 finishStep 收尾；兜底：没有待执行步骤则补完成
            if (run.status === 'queued' || run.status === 'running') { try { store.finishStep(run.id, '__none__'); } catch {} }
            continue;
          }
          if (step.status === 'running') {
            if (stopIfNeeded(run, step)) continue;
            if (!step.runId) {
              const at = Number(step.startedAt || run.updatedAt || 0);
              if (at && now() - at > 8000) store.failStepByRunner(run.id, step.id, '执行端未关联运行，已停止重试（避免重复启动）');
              continue;
            }
            let r = null; try { r = manager.get(step.runId); } catch { r = null; }
            if (!r) {
              const at = Number(step.startedAt || run.updatedAt || 0);
              if (at && now() - at > 15000) {
                clearWatch(step.runId);
                store.failStepByRunner(run.id, step.id, '运行记录已丢失（不自动重放，避免重复启动）');
              }
              continue;
            }
            if (!TERMINAL_RUN.has(r.status)) watch(run, step);
            if (TERMINAL_RUN.has(r.status)) {
              clearWatch(step.runId);
              if (r.status === 'completed') { const txt = String(r.resultPreview || '').trim() || deltas(step.runId); store.finishStep(run.id, step.id, { ok: true, resultPreview: txt }); }
              else store.finishStep(run.id, step.id, { ok: false, error: r.error || `执行端状态：${r.status}` });
            }
            continue;
          }
          // pending：过闸并开始
          if (run.online === false) { store.beginStep(run.id, step.id, { online: false }); continue; }
          const started = store.beginStep(run.id, step.id, { online: true });
          if (!started.ok) continue;
          try {
            let sid = started.run.sessionId || '';
            if (!sid) { sid = String(await createSession(`自主·${String(run.title).slice(0, 50)}`, { group: 'workspace' }) || '').trim(); if (!sid) throw new Error('未能创建自主工作会话'); store.setSession(run.id, sid); }
            const fresh = store.getRun(run.id);
            if (stopIfNeeded(fresh, fresh.steps.find(s => s.id === step.id))) continue;
            const r = manager.create({
              sessionId: sid, clientRequestId: `${run.id}:${step.id}:${Number(step.startedAt || 0)}`,
              message: stepPrompt(started.run, { ...step, index: step.index }), title: `自主·${run.title}`.slice(0, 80),
              model: modelString(), stream: true, backgroundRecovery: false,
            }, { headers: {}, socket: { remoteAddress: '127.0.0.1' } });
            if (!r?.id) throw new Error('runManager 未返回 runId');
            const attached = store.attachStepRun(run.id, step.id, r.id, { sessionId: sid });
            watch(attached, attached.steps.find(s => s.id === step.id));
          } catch (e) { try { store.failStepByRunner(run.id, step.id, `启动执行失败：${String(e?.message || e).slice(0, 160)}`); } catch {} }
        } catch {}
      }
    })().finally(() => { active = null; });
    return active;
  }
  return { tick };
}
