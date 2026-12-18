// engine/device-relay.mjs —— 多端接力（2.249.0）
//
// 目标：手机发起 → 电脑（host）执行 → 手机暂停/停止/看预览。
//  - 设备能力：view / initiate / receive / control / preview（由 pairing 设备记录授权）。
//  - 状态机：queued → running → completed/failed/stopped/cancelled；paused 可再继续。
//  - 暂停/停止/继续请求先写 pendingControl（显示为「待确认」），只有执行端回执（ack）后才变
//    stopped/paused/running；执行端离线时永远停留在待确认，不假装已停止。
//  - clientRequestId 幂等：重连/重试重复提交返回同一任务；host worker claim 后先落盘 running
//    再建 run，进程内 tick 与 runManager 的 clientRequestId 双重防重复启动。
//  - 每轮检查发起/执行设备是否仍存在且保有相应能力；撤权后不能派发，排队任务取消、运行中任务停止。
//  - 真正的 host 执行由 createHostRelayRunner 通过 runManager + createSession 驱动；远端执行端可用
//    claim/progress/ack/finish 接口执行。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { atomicWriteText } from './atomic-io.mjs';
import { DEVICE_CAPABILITIES, deviceCapabilities } from './pairing.mjs';

export const RELAY_REL = path.join('记忆', '运行时', '多端接力.json');
export const RELAY_TERMINAL = Object.freeze(['completed', 'failed', 'stopped', 'cancelled']);
export const RELAY_ONLINE_MS = 120_000;
const MAX_JOBS = 120;
const MAX_EVENTS = 60;
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const iso = d => { const t = d instanceof Date ? d : new Date(d ?? Date.now()); return Number.isNaN(t.getTime()) ? new Date().toISOString() : t.toISOString(); };
const newId = prefix => `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
const TERMINAL = new Set(RELAY_TERMINAL);
const HOST = Object.freeze({ kind: 'host', id: 'host', name: '这台电脑' });
const allCaps = () => [...DEVICE_CAPABILITIES];

export function relayFilePath(wsRoot) { return path.join(path.resolve(String(wsRoot || '')), RELAY_REL); }

function displayStatusOf(job) {
  const p = job?.pendingControl;
  if (p) return p.action === 'stop' ? 'stopping' : p.action === 'pause' ? 'pausing' : 'resuming';
  return job?.status || 'queued';
}

export function createDeviceRelayStore({ wsRoot, deviceGetter = () => null, now = () => new Date() } = {}) {
  const root = () => path.resolve(String(typeof wsRoot === 'function' ? wsRoot() : wsRoot || ''));
  const nowDate = () => { const d = now(); return d instanceof Date ? d : new Date(d); };
  const stamp = () => iso(nowDate());
  const load = () => {
    try {
      const raw = JSON.parse(fs.readFileSync(relayFilePath(root()), 'utf8'));
      return { jobs: Array.isArray(raw?.jobs) ? raw.jobs : [] };
    } catch (e) {
      if (e?.code === 'ENOENT') return { jobs: [] };
      throw bad('多端接力数据读取失败（原文件保留，未覆盖）', 500);
    }
  };
  const save = state => {
    // 只保留最近 120 条；优先删最老的终态任务
    if (state.jobs.length > MAX_JOBS) {
      const overflow = state.jobs.length - MAX_JOBS;
      let removed = 0;
      for (let i = 0; i < state.jobs.length && removed < overflow; i++) {
        if (TERMINAL.has(state.jobs[i].status)) { state.jobs.splice(i, 1); i--; removed++; }
      }
      if (state.jobs.length > MAX_JOBS) state.jobs.splice(0, state.jobs.length - MAX_JOBS);
    }
    fs.mkdirSync(path.dirname(relayFilePath(root())), { recursive: true });
    atomicWriteText(relayFilePath(root()), JSON.stringify({ jobs: state.jobs }, null, 2));
  };

  function deviceInfo(id) {
    if (!id || id === 'host') return null;
    let d = null;
    try { d = deviceGetter(String(id)); } catch { d = null; }
    if (!d) return null;
    return { id: d.id || String(id), name: d.name || '设备', capabilities: deviceCapabilities(d), lastSeenAt: d.lastSeenAt || null, createdAt: d.createdAt || null };
  }
  function resolveActor(actor) {
    if (!actor) return null;
    if (actor.kind === 'host') return { ...HOST, capabilities: allCaps() };
    if (actor.kind !== 'device' || !actor.id) return null;
    const d = deviceInfo(actor.id);
    return d ? { kind: 'device', id: d.id, name: d.name, capabilities: d.capabilities, lastSeenAt: d.lastSeenAt } : null;
  }
  const requireActor = (actor, cap = null) => {
    const a = resolveActor(actor);
    if (!a) throw bad('设备已撤权或不存在，不能继续操作', 403);
    if (cap && !a.capabilities.includes(cap)) throw bad(`设备没有「${cap}」能力`, 403);
    return a;
  };
  const findJob = (state, id) => {
    const job = state.jobs.find(j => j && j.id === String(id || '').trim());
    if (!job) throw bad('接力任务不存在', 404);
    return job;
  };
  const event = (job, type, text, by = null) => {
    job.events = Array.isArray(job.events) ? job.events : [];
    job.events.push({ at: stamp(), type, text: String(text || '').slice(0, 240), ...(by ? { by: { kind: by.kind, id: by.id, name: by.name } } : {}) });
    if (job.events.length > MAX_EVENTS) job.events = job.events.slice(-MAX_EVENTS);
  };
  function executorName(executor) {
    if (executor === 'host') return '这台电脑';
    return deviceInfo(executor)?.name || '已撤权/不存在的设备';
  }
  function executorOnline(job) {
    if (job.executor === 'host') return true; // host worker 在服务进程里运行
    const d = deviceInfo(job.executor);
    if (!d || !d.capabilities.includes('receive') || !d.lastSeenAt) return false;
    const at = Date.parse(d.lastSeenAt);
    return Number.isFinite(at) && (nowDate().getTime() - at <= RELAY_ONLINE_MS);
  }
  function view(job) {
    const pending = job.pendingControl || null;
    return {
      id: job.id, title: job.title, prompt: job.prompt,
      initiator: job.initiator, executor: job.executor, executorName: executorName(job.executor),
      status: job.status, displayStatus: displayStatusOf(job), pendingControl: pending,
      executorOnline: executorOnline(job), progress: job.progress || { percent: 0, message: '', updatedAt: job.updatedAt },
      preview: job.preview || null, sessionId: job.sessionId || '', runId: job.runId || '', runIds: Array.isArray(job.runIds) ? job.runIds : [],
      createdAt: job.createdAt || '', updatedAt: job.updatedAt || '', startedAt: job.startedAt || '', pausedAt: job.pausedAt || '',
      resumedAt: job.resumedAt || '', finishedAt: job.finishedAt || '', stopAckAt: job.stopAckAt || '',
      startReceipt: job.startReceipt || null, error: job.error || '', revokedReason: job.revokedReason || '',
      clientRequestId: job.clientRequestId || '', events: Array.isArray(job.events) ? job.events.slice(-20) : [],
    };
  }

  function createJob(actor, input = {}) {
    const a = requireActor(actor, 'initiate');
    const prompt = clip(input.prompt, 4000);
    if (!prompt) throw bad('缺少任务内容');
    const title = clip(input.title, 120) || prompt.slice(0, 30);
    const executor = String(input.executor || 'host').trim() || 'host';
    if (executor !== 'host') {
      const d = deviceInfo(executor);
      if (!d) throw bad('执行端不存在或已撤权', 403);
      if (!d.capabilities.includes('receive')) throw bad('执行端没有「receive（接收执行）」能力', 403);
    }
    const reqId = clip(input.clientRequestId, 120);
    const state = load();
    if (reqId) {
      const ex = state.jobs.find(j => j.initiator?.id === a.id && j.initiator?.kind === a.kind && j.clientRequestId === reqId);
      if (ex) return view(ex); // 重连/重试幂等，不重复创建
    }
    const at = stamp();
    const job = {
      id: newId('r'), title, prompt, initiator: { kind: a.kind, id: a.id, name: a.name }, executor,
      status: 'queued', pendingControl: null, executorOnline: undefined,
      progress: { percent: 0, message: '等待执行端接单', updatedAt: at }, preview: null,
      sessionId: '', runId: '', runIds: [], startReceipt: null, stopAckAt: '', pausedAt: '', resumedAt: '', finishedAt: '',
      createdAt: at, updatedAt: at, error: '', revokedReason: '', clientRequestId: reqId, events: [],
    };
    event(job, 'created', `发起任务（执行端：${executor === 'host' ? '这台电脑' : executorName(executor)}）`, a);
    state.jobs.push(job);
    save(state);
    return view(job);
  }

  function getJob(actor, id) {
    requireActor(actor, 'view');
    return view(findJob(load(), id));
  }
  function listJobs(actor, { limit = 50 } = {}) {
    requireActor(actor, 'view');
    const state = load();
    return state.jobs.slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, Math.max(1, Math.min(100, Number(limit) || 50))).map(view);
  }

  function claimJob(actor, id) {
    const a = requireActor(actor, actor?.kind === 'device' ? 'receive' : null);
    const state = load(), job = findJob(state, id);
    const mine = job.executor === (a.kind === 'host' ? 'host' : a.id);
    if (!mine) throw bad('只有该任务的执行端可以接单', 403);
    if (job.status === 'running' && job.startReceipt?.by?.id === a.id) return view(job); // 同执行端重复 claim 幂等
    if (job.status !== 'queued') throw bad('任务当前不可接单', 409);
    const at = stamp();
    job.status = 'running'; job.startedAt = at; job.updatedAt = at;
    job.startReceipt = { at, by: { kind: a.kind, id: a.id, name: a.name } };
    job.progress = { percent: Math.max(5, Number(job.progress?.percent) || 0), message: '执行端已接单', updatedAt: at };
    event(job, 'claimed', '执行端已接单（开始回执）', a);
    save(state);
    return view(job);
  }

  function attachRun(actor, id, { runId, sessionId } = {}) {
    const a = requireActor(actor, actor?.kind === 'device' ? 'receive' : null);
    const state = load(), job = findJob(state, id);
    if (job.executor !== (a.kind === 'host' ? 'host' : a.id)) throw bad('只有执行端可以关联运行', 403);
    if (job.status !== 'running') throw bad('任务不在执行中', 409);
    const rid = clip(runId, 200), sid = clip(sessionId, 200);
    if (!rid) throw bad('缺少 runId');
    if (job.runId && job.runId !== rid) throw bad('任务已经关联了另一条运行，拒绝重复启动', 409);
    if (job.runId === rid) return view(job);
    job.runId = rid; if (sid) job.sessionId = sid;
    job.runIds = Array.isArray(job.runIds) ? job.runIds : [];
    if (!job.runIds.includes(rid)) job.runIds.push(rid);
    job.eventSeq = 0; job.outputText = '';
    job.updatedAt = stamp();
    event(job, 'run_attached', `电脑开始执行（run ${rid}）`, a);
    save(state);
    return view(job);
  }

  function updateProgress(actor, id, patch = {}) {
    const a = requireActor(actor, actor?.kind === 'device' ? 'receive' : null);
    const state = load(), job = findJob(state, id);
    const mine = job.executor === (a.kind === 'host' ? 'host' : a.id);
    if (!mine && !(a.kind === 'host')) throw bad('只有执行端可以回传进度', 403);
    if (TERMINAL.has(job.status)) return view(job);
    const at = stamp();
    const cur = job.progress || { percent: 0, message: '', updatedAt: at };
    const pct = patch.percent === undefined ? cur.percent : Math.max(0, Math.min(100, Number(patch.percent) || 0));
    const msg = patch.message === undefined ? cur.message : clip(patch.message, 200);
    job.progress = { percent: pct, message: msg, updatedAt: at };
    if (patch.preview !== undefined && patch.preview !== null) {
      const p = typeof patch.preview === 'string' ? { text: patch.preview } : patch.preview;
      job.preview = { text: clip(p.text, 1200), ...(p.url ? { url: clip(p.url, 500) } : {}), at };
    }
    if (patch.eventSeq !== undefined) job.eventSeq = Math.max(Number(job.eventSeq) || 0, Number(patch.eventSeq) || 0);
    if (patch.outputText !== undefined) job.outputText = String(patch.outputText || '').slice(-4000);
    job.updatedAt = at;
    save(state);
    return view(job);
  }

  function requestControl(actor, id, action) {
    const a = requireActor(actor, 'control');
    const act = String(action || '').trim();
    if (!['pause', 'resume', 'stop'].includes(act)) throw bad('action 只支持 pause / resume / stop');
    const state = load(), job = findJob(state, id);
    if (job.pendingControl) {
      if (job.pendingControl.action === act) return view(job); // 重复点击幂等
      throw bad('已有待确认的操作，请等待执行端回执', 409);
    }
    if (TERMINAL.has(job.status)) {
      if (act === 'stop' && job.status === 'stopped') return view(job);
      throw bad('任务已经结束', 409);
    }
    if (act === 'pause' && job.status !== 'running') throw bad('只有执行中的任务可以暂停', 409);
    if (act === 'resume' && job.status !== 'paused') throw bad('只有已暂停的任务可以继续', 409);
    if (act === 'stop' && !['queued', 'running', 'paused'].includes(job.status)) throw bad('任务当前不能停止', 409);
    const at = stamp();
    job.pendingControl = { action: act, requestedAt: at, requestedBy: { kind: a.kind, id: a.id, name: a.name } };
    job.updatedAt = at;
    event(job, `control_${act}_requested`, act === 'stop' ? '请求停止（等待执行端回执）' : act === 'pause' ? '请求暂停（等待执行端回执）' : '请求继续（等待执行端回执）', a);
    save(state);
    return view(job);
  }

  /** 执行端回执：只有回执后才把 pendingControl 落实为 stopped / paused / running。 */
  function applyControlAck(actor, id, action) {
    const a = requireActor(actor, actor?.kind === 'device' ? 'receive' : null);
    const state = load(), job = findJob(state, id);
    const mine = job.executor === (a.kind === 'host' ? 'host' : a.id);
    if (!mine) throw bad('只有执行端可以回执', 403);
    const act = String(action || '').trim();
    const p = job.pendingControl;
    if (!p || p.action !== act) throw bad('没有对应的待确认操作', 409);
    const at = stamp();
    if (act === 'stop') {
      job.status = 'stopped'; job.stopAckAt = at; job.finishedAt = at; job.pendingControl = null;
      job.progress = { percent: 100, message: '已停止（执行端已回执）', updatedAt: at };
      job.updatedAt = at; event(job, 'stop_acked', '执行端回执：已停止', a);
    } else if (act === 'pause') {
      job.status = 'paused'; job.pausedAt = at; job.pendingControl = null;
      job.progress = { percent: Math.min(99, Number(job.progress?.percent) || 0), message: '已暂停（执行端已回执）', updatedAt: at };
      job.updatedAt = at; event(job, 'pause_acked', '执行端回执：已暂停', a);
    } else if (act === 'resume') {
      job.status = 'running'; job.resumedAt = at; job.pendingControl = null;
      job.progress = { percent: Math.max(10, Number(job.progress?.percent) || 0), message: '继续执行', updatedAt: at };
      job.updatedAt = at; event(job, 'resume_acked', '执行端回执：继续执行', a);
    } else throw bad('action 只支持 pause / resume / stop');
    save(state);
    return view(job);
  }

  /** host worker 在暂停后继续：关联新 run 并清除 resume 待确认。 */
  function resumeWithRun(actor, id, { runId, sessionId } = {}) {
    const a = requireActor(actor, actor?.kind === 'device' ? 'receive' : null);
    const state = load(), job = findJob(state, id);
    if (job.executor !== (a.kind === 'host' ? 'host' : a.id)) throw bad('只有执行端可以继续运行', 403);
    if (job.status !== 'paused') throw bad('任务不在暂停状态', 409);
    const rid = clip(runId, 200), sid = clip(sessionId, 200);
    if (!rid) throw bad('缺少 runId');
    const at = stamp();
    job.status = 'running'; job.runId = rid; if (sid) job.sessionId = sid;
    job.runIds = Array.isArray(job.runIds) ? job.runIds : [];
    if (!job.runIds.includes(rid)) job.runIds.push(rid);
    job.eventSeq = 0; job.outputText = '';
    job.resumedAt = at; job.pendingControl = null;
    job.progress = { percent: 10, message: '继续执行', updatedAt: at };
    job.updatedAt = at;
    event(job, 'resumed', `关联新的运行继续执行（run ${rid}）`, a);
    save(state);
    return view(job);
  }

  function finishJob(actor, id, { status = 'completed', resultPreview = '', error = '' } = {}) {
    const a = requireActor(actor, actor?.kind === 'device' ? 'receive' : null);
    const state = load(), job = findJob(state, id);
    if (job.executor !== (a.kind === 'host' ? 'host' : a.id)) throw bad('只有执行端可以结束任务', 403);
    if (TERMINAL.has(job.status)) return view(job);
    if (!['completed', 'failed'].includes(status)) throw bad('status 只支持 completed / failed');
    const at = stamp();
    job.status = status; job.pendingControl = null; job.finishedAt = at; job.updatedAt = at;
    job.error = status === 'failed' ? clip(error || '执行失败', 300) : '';
    job.progress = { percent: 100, message: status === 'completed' ? '已完成' : '执行失败', updatedAt: at };
    if (resultPreview) job.preview = { ...(job.preview || {}), text: clip(resultPreview, 1200), at };
    event(job, status === 'completed' ? 'completed' : 'failed', status === 'completed' ? '执行端回执：任务完成' : `执行端回执：失败（${job.error}）`, a);
    save(state);
    return view(job);
  }

  function markRevoked(id, reason) {
    const state = load(), job = findJob(state, id);
    job.revokedReason = clip(reason || '设备已撤权', 120); job.updatedAt = stamp();
    event(job, 'revoked', `停止派发：${job.revokedReason}`);
    save(state);
    return view(job);
  }
  function cancelRevoked(id, reason) {
    const state = load(), job = findJob(state, id);
    if (TERMINAL.has(job.status)) return view(job);
    const at = stamp();
    job.status = 'cancelled'; job.pendingControl = null; job.finishedAt = at; job.updatedAt = at;
    job.error = clip(reason || '设备已撤权', 200); job.revokedReason = job.error;
    job.progress = { percent: 100, message: `已取消：${job.error}`, updatedAt: at };
    event(job, 'cancelled', `任务取消：${job.error}`);
    save(state);
    return view(job);
  }

  return {
    createJob, getJob, listJobs, claimJob, attachRun, updateProgress, requestControl, applyControlAck,
    resumeWithRun, finishJob, markRevoked, cancelRevoked,
    deviceFor: deviceInfo, resolveActor, workerSnapshot: () => load().jobs.map(j => JSON.parse(JSON.stringify(j))),
    file: () => relayFilePath(root()),
  };
}

// ── host 执行器（运行在服务端，电脑=host）────────────────────────────
function buildRelayPrompt(job) {
  return [
    `【多端接力任务】「${job.title}」`,
    `由${job.initiator?.kind === 'host' ? '这台电脑' : `设备「${job.initiator?.name || job.initiator?.id}」`}发起，现在由你在这台电脑上执行。`,
    job.prompt,
    '请直接开始执行并把结果留在本会话；需要用户确认时明确说明。不要重复已经完成的工作。',
  ].join('\n');
}
function buildContinuationPrompt(job) {
  const last = job.preview?.text || job.progress?.message || '（没有更早的预览）';
  return [
    `【多端接力任务·继续】「${job.title}」`,
    `原任务：${job.prompt}`,
    `上次停下的进度：${last}`,
    '请从中断处继续，不要重复已经完成的部分；完成后把结果留在本会话。',
  ].join('\n');
}

export function createHostRelayRunner({ store, manager, createSession, getModel = () => null, now = () => Date.now() } = {}) {
  if (!store || !manager || typeof manager.create !== 'function' || typeof manager.get !== 'function' || typeof createSession !== 'function') {
    throw new Error('createHostRelayRunner 需要 store / manager / createSession');
  }
  const host = { ...HOST };
  const TERMINAL_RUN = new Set(['completed', 'failed', 'stopped', 'interrupted']);
  const modelString = () => { try { const m = getModel(); return m ? `${m.provider}/${m.id}` : undefined; } catch { return undefined; } };
  const percentFor = run => {
    if (run.status === 'completed') return 100;
    const ph = String(run.phase || '');
    if (ph === 'thinking' || ph === 'reasoning') return 25;
    if (ph === 'delivering' || ph === 'committing') return 85;
    if (ph === 'executing') return 55;
    if (ph === 'failed' || ph === 'stopped') return 100;
    return 35;
  };
  const messageFor = run => {
    if (run.status === 'completed') return '已完成';
    if (run.phase === 'thinking' || run.phase === 'reasoning') return '正在思考…';
    if (run.phase === 'executing') return run.step ? `执行中 · ${run.step}` : '执行中…';
    if (run.phase === 'delivering') return '正在整理交付…';
    return run.phase ? `执行中（${run.phase}）` : '执行中…';
  };
  let active = null;
  async function tick() {
    if (active) return active;
    active = (async () => {
      const jobs = store.workerSnapshot().filter(j => j.executor === 'host' && !TERMINAL.has(j.status));
      for (const job of jobs) {
        try {
          // 设备撤权：发起或执行设备不再可用 → 取消/停止（运行中的先停 run，终态后再取消）
          let revoked = '';
          if (job.initiator?.kind === 'device') {
            const d = store.deviceFor(job.initiator.id);
            if (!d || !d.capabilities.includes('initiate')) revoked = '发起设备已撤权或失去发起能力';
          }
          if (!revoked && job.executor !== 'host') {
            const d = store.deviceFor(job.executor);
            if (!d || !d.capabilities.includes('receive')) revoked = '执行设备已撤权或失去接收能力';
          }
          if (revoked) {
            if (job.runId && job.status === 'running') {
              try { manager.stop(job.runId); } catch {}
              const run = manager.get(job.runId); if (!run || TERMINAL_RUN.has(run.status)) store.cancelRevoked(job.id, revoked); else store.markRevoked(job.id, revoked);
            } else store.cancelRevoked(job.id, revoked);
            continue;
          }
          if (job.status === 'queued') {
            if (job.pendingControl?.action === 'stop') { store.applyControlAck(host, job.id, 'stop'); continue; }
            let claimed = null;
            try { claimed = store.claimJob(host, job.id); } catch { continue; }
            if (claimed.status !== 'running' || claimed.runId) continue;
            try {
              let sid = claimed.sessionId || '';
              if (!sid) sid = String(await createSession(`接力·${claimed.title}`.slice(0, 60), { group: 'workspace' }) || '').trim();
              if (!sid) throw new Error('未能创建接力会话');
              const run = manager.create({
                sessionId: sid, clientRequestId: claimed.id, message: buildRelayPrompt(claimed), title: claimed.title || '多端接力',
                model: modelString(), stream: true, backgroundRecovery: false,
              }, { headers: {}, socket: { remoteAddress: '127.0.0.1' } });
              if (!run?.id) throw new Error('runManager 未返回 runId');
              store.attachRun(host, claimed.id, { runId: run.id, sessionId: sid });
              store.updateProgress(host, claimed.id, { percent: 8, message: '电脑已开始执行', preview: null });
            } catch (e) {
              try { store.finishJob(host, job.id, { status: 'failed', error: `启动执行失败：${String(e?.message || e).slice(0, 160)}` }); } catch { try { store.cancelRevoked(job.id, 'executor_launch_failed'); } catch {} }
            }
            continue;
          }
          if (job.status === 'paused') {
            if (job.pendingControl?.action === 'resume') {
              try {
                let sid = job.sessionId;
                if (!sid) sid = String(await createSession(`接力·${job.title}`.slice(0, 60), { group: 'workspace' }) || '').trim();
                const run = manager.create({
                  sessionId: sid, clientRequestId: `${job.id}:resume:${(job.runIds || []).length}`, message: buildContinuationPrompt(job), title: job.title || '多端接力',
                  model: modelString(), stream: true, backgroundRecovery: false,
                }, { headers: {}, socket: { remoteAddress: '127.0.0.1' } });
                if (!run?.id) throw new Error('runManager 未返回 runId');
                store.resumeWithRun(host, job.id, { runId: run.id, sessionId: sid });
              } catch (e) {
                try { store.finishJob(host, job.id, { status: 'failed', error: `继续执行失败：${String(e?.message || e).slice(0, 160)}` }); } catch {}
              }
            } else if (job.pendingControl?.action === 'stop') {
              try { store.applyControlAck(host, job.id, 'stop'); } catch {}
            }
            continue;
          }
          if (job.status !== 'running') continue;
          if (!job.runId) {
            // claim 后、attachRun 前崩溃/中断：不重复启动；给一个短窗口后按失败落盘
            const at = Date.parse(job.updatedAt || job.startedAt || 0);
            if (!Number.isFinite(at) || now() - at > 5000) { try { store.finishJob(host, job.id, { status: 'failed', error: '执行端未关联运行，已停止重试（避免重复启动）' }); } catch {} }
            continue;
          }
          let run = null;
          try { run = manager.get(job.runId); } catch { run = null; }
          if (!run) {
            const at = Date.parse(job.updatedAt || job.startedAt || 0);
            if (!Number.isFinite(at) || now() - at > 15000) { try { store.finishJob(host, job.id, { status: 'failed', error: '运行记录已丢失（不自动重放，避免重复启动）' }); } catch {} }
            continue;
          }
          const pend = job.pendingControl;
          if (pend?.action === 'stop') {
            if (!TERMINAL_RUN.has(run.status)) {
              try { manager.stop(job.runId); } catch {}
              store.updateProgress(host, job.id, { message: '正在停止，等待执行端回执…' });
            } else {
              store.applyControlAck(host, job.id, 'stop'); // 只有执行端确认运行已停下才关单
            }
            continue;
          }
          if (pend?.action === 'pause') {
            if (!TERMINAL_RUN.has(run.status)) {
              try { manager.stop(job.runId); } catch {}
              store.updateProgress(host, job.id, { message: '正在暂停，等待执行端回执…' });
            } else if (run.status === 'completed') {
              store.finishJob(host, job.id, { status: 'completed', resultPreview: run.resultPreview || '' });
            } else {
              store.applyControlAck(host, job.id, 'pause');
            }
            continue;
          }
          if (job.revokedReason) {
            if (!TERMINAL_RUN.has(run.status)) { try { manager.stop(job.runId); } catch {} }
            else store.cancelRevoked(job.id, job.revokedReason);
            continue;
          }
          // 进度预览：从 run 事件流里累积模型输出的 delta 文本（run 记录本身不保存最终全文）
          let events = [];
          try { if (typeof manager.readAfter === 'function') events = manager.readAfter(job.runId, Number(job.eventSeq) || 0) || []; } catch { events = []; }
          const delta = events.filter(e => e?.type === 'delta' && typeof e?.data?.text === 'string').map(e => e.data.text).join('');
          const merged = (String(job.outputText || '') + delta).slice(-1200);
          const nextSeq = events.reduce((m, e) => Math.max(m, Number(e?.seq) || 0), Number(job.eventSeq) || 0);
          if (nextSeq !== (Number(job.eventSeq) || 0) || delta) {
            store.updateProgress(host, job.id, { ...(delta ? { preview: { text: merged } } : {}), eventSeq: nextSeq, outputText: merged });
          }
          if (TERMINAL_RUN.has(run.status)) {
            if (run.status === 'completed') {
              store.finishJob(host, job.id, { status: 'completed', resultPreview: run.resultPreview || merged || job.preview?.text || '' });
            } else {
              store.finishJob(host, job.id, { status: 'failed', error: run.error || `执行端状态：${run.status}` });
            }
            continue;
          }
          const pct = percentFor(run), msg = messageFor(run);
          const nextPreview = run.resultPreview && run.resultPreview !== (job.preview?.text || '') ? { text: run.resultPreview } : undefined;
          if (pct !== Number(job.progress?.percent) || msg !== job.progress?.message || nextPreview) {
            store.updateProgress(host, job.id, { percent: pct, message: msg, ...(nextPreview ? { preview: nextPreview } : {}) });
          }
        } catch (e) {
          // 单个任务的异常不能拖垮整轮 tick；保留状态等待下一轮或人工处理
        }
      }
    })().finally(() => { active = null; });
    return active;
  }
  return { tick };
}
