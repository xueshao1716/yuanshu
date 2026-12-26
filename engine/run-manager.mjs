import { EventEmitter } from 'node:events'
import { deriveRunObservability } from './run-observability.mjs'
import { createBackgroundRecovery, newRecoveryPolicy, RUN_SLICE_MS, scopeKey, checkpointBlockReason } from './run-recovery.mjs'
import { belongs, runControl } from './run-continuity.mjs'
import { createMessageReceipts } from './message-receipts.mjs'
import { createSupplements } from './run-supplements.mjs'
import { supplementChannel } from './supplement-channel.mjs'
import { admitVoiceRun } from './media/run-admission.mjs'
import { createRunExecutionIdentity, isMotherExecutionCandidate } from './run-execution-identity.mjs'

const TERMINAL = new Set(['completed', 'failed', 'stopped', 'interrupted'])

function publicCheckpointEvent(data) {
  const {phase, step, checkpointKind, turn, historyCount, historyDigest} = data || {}
  return {phase, step, checkpointKind, turn, historyCount, historyDigest}
}

function createSseParser(onEvent) {
  let buffer = ''
  const consume = block => {
    if (!block || block.startsWith(':')) return
    let type = 'message'
    const dataLines = []
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) type = line.slice(6).trim()
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
    }
    if (!dataLines.length) return
    const raw = dataLines.join('\n')
    let data = raw
    try { data = JSON.parse(raw) } catch {}
    onEvent(type, data)
  }
  return {
    push(chunk) {
      buffer += String(chunk)
      let boundary
      while ((boundary = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const match = buffer.slice(boundary).match(/^(?:\r?\n){2}/)?.[0] || '\n\n'
        consume(buffer.slice(0, boundary))
        buffer = buffer.slice(boundary + match.length)
      }
    },
    flush() {
      consume(buffer.trim())
      buffer = ''
    },
  }
}

function createExecutionIo({ headers = {}, socket = {}, onEvent }) {
  const req = new EventEmitter()
  req.headers = { ...headers }
  req.socket = { remoteAddress: '127.0.0.1', ...socket }
  req.destroyed = false

  const res = new EventEmitter()
  const parser = createSseParser(onEvent)
  res.statusCode = 200
  res.headers = {}
  res.writableEnded = false
  res.setHeader = (name, value) => { res.headers[String(name).toLowerCase()] = value }
  res.writeHead = (code, responseHeaders = {}) => {
    res.statusCode = code
    for (const [name, value] of Object.entries(responseHeaders)) res.setHeader(name, value)
    return res
  }
  res.write = chunk => {
    if (res.writableEnded) return false
    parser.push(chunk)
    return true
  }
  res.end = chunk => {
    if (res.writableEnded) return res
    if (chunk != null) parser.push(chunk)
    parser.flush()
    res.writableEnded = true
    res.emit('finish')
    return res
  }

  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    req.destroyed = true
    req.emit('close')
  }
  return { req, res, close }
}

export function createRunManager({ store, eventLog, executeChat, instanceId, onSessionUpdated = null, onRunFinished = null, checkRunDelivery = null, effects = null, workspaceScope = () => null, continuityActor = () => null, scheduleRecovery, identityNow = Date.now }) {
  const executions = new Map()
  const identities = createRunExecutionIdentity({ store, executions, instanceId, workspaceScope, now: identityNow })
  let recovery

  const checkpointForEvent = (type, data = {}) => {
    const name = data?.name || data?.toolName || ''
    if (type === 'run_started') return { phase: 'executing', step: 'chat' }
    if (type === 'reasoning') return { phase: 'thinking', step: 'reasoning' }
    if (type === 'tool' || type === 'tool_start' || type === 'tool_started') return { phase: 'executing', step: name ? `tool:${name}` : 'tool' }
    if (type === 'tool_end' || type === 'tool_finished') return { phase: 'executing', step: name ? `tool:${name}:done` : 'tool:done' }
    if (type === 'checkpoint') {
      // The SSE payload emitted by the checkpoint writer has a transport
      // phase (`executing`) as well as the canonical logical kind
      // (`tool_plan`, `model_request`, ...). Persist the latter so recovery
      // can select the correct replay path after the event has crossed the
      // manager boundary.
      const checkpointKind = typeof data.checkpointKind === 'string' && data.checkpointKind
        ? data.checkpointKind
        : data.phase || 'checkpoint'
      const logicalKind = checkpointKind === 'tool_results' || checkpointKind === 'model_response' || checkpointKind === 'model_request' || checkpointKind === 'tool_plan'
        ? checkpointKind
        : null
      return {
      phase: 'executing',
      step: logicalKind === 'tool_results' ? 'tool-results' : logicalKind === 'model_response' ? 'model-response' : logicalKind === 'model_request' ? 'model-request' : 'tool-plan',
      checkpointKind,
      ...(Number.isInteger(data.turn) ? { turn: data.turn } : {}),
      ...(Array.isArray(data.toolPlan) ? { toolPlan: data.toolPlan } : {}),
      ...(data.historySnapshot && typeof data.historySnapshot === 'object' ? { historySnapshot: data.historySnapshot } : data.v === 1 && Array.isArray(data.messages) ? { historySnapshot: { v: 1, turn: data.turn, messages: data.messages, digest: data.digest } } : {}),
      ...(data.historyDigest || data.digest ? { historyDigest: String(data.historyDigest || data.digest) } : {}),
      ...(Number.isInteger(data.historyCount) ? { historyCount: data.historyCount } : Array.isArray(data.messages) ? { historyCount: data.messages.length } : {}),
      }
    }
    if (type === 'handoff') return { phase: 'executing', step: 'handoff' }
    if (type === 'memory_written') return { phase: 'remembering', step: 'memory' }
    if (type === 'artifact_created') return { phase: 'delivering', step: 'artifact' }
    if (type === 'session_updated') return { phase: 'delivering', step: 'session:commit' }
    if (type === 'error' || type === 'failed') return { phase: 'failed', step: 'error' }
    if (type === 'completed' || type === 'done') return { phase: 'completed', step: 'done' }
    if (type === 'stopped') return { phase: 'stopped', step: 'stopped' }
    if (type === 'interrupted') return { phase: 'interrupted', step: 'recover' }
    return null
  }

  const append = (run, type, data = {}) => {
    // Conservative approval barrier: a restarted process cannot settle the old promise.
    if (type === 'confirm') store.update(run.id, { approvalRequired: true })
    const event = eventLog.append({
      runId: run.id,
      sessionId: run.sessionId,
      type,
      data: type === 'checkpoint' ? publicCheckpointEvent(data) : data,
    })
    if (effects && data?.effectKey) {
      try {
        if (type === 'tool' || type === 'tool_start' || type === 'tool_started') {
          effects.begin(run.id, data.effectKey, {
            toolName: data.name || data.toolName,
            argsHash: data.argsHash,
            ordinal: data.ordinal,
            turn: data.turn,
            attempt: run.checkpoint?.attempt,
          })
        } else if (type === 'tool_end' || type === 'tool_finished') {
          if (data.uncertain) effects.markUncertain(run.id, data.effectKey, 'tool_reported_uncertain')
          // The unified scheduler commits full host evidence before it emits
          // this event. The public output is only a truncated UI preview.
          else if (effects.get?.(run.id, data.effectKey)?.state !== 'completed') {
            effects.complete(run.id, data.effectKey, { text: data.output || '', isError: data.isError === true })
          }
        }
      } catch {}
    }
    const patch = checkpointForEvent(type, data)
    if (patch && typeof store.saveCheckpoint === 'function') {
      try {
        const steps = typeof effects?.list === 'function' ? effects.list(run.id) : []
        store.saveCheckpoint(run.id, {
          ...patch,
          lastEventSeq: event.seq,
          completedSteps: steps.filter(step => step.state === 'completed').map(step => step.key),
          uncertainSteps: steps.filter(step => step.state === 'uncertain').map(step => step.key),
          pendingSteps: steps.filter(step => step.state === 'started').map(step => step.key),
        })
      } catch {}
    }
    return event
  }

  const supplements = createSupplements({store,executions,continuityActor,workspaceScope,append})
  const makeControl = (run, body, context = {}) => {
    const now = Date.now()
    // Only scheduler-owned continuations inherit the automatic window. A manual
    // retry may follow a network failure that left the old policy marked running.
    const executionBudgetMs = context.automaticRecovery === true && run.backgroundRecovery?.state === 'running'
      ? Math.max(1, Math.min(RUN_SLICE_MS, Date.parse(run.backgroundRecovery.deadlineAt) - now)) : RUN_SLICE_MS
    const runContext = {
      executionBudgetMs,
      // 中途插话：元枢循环在下一轮模型调用前 take()；Pi 引擎挂 sink 走原生 steer()。
      steering: { queue: [], sink: null, take() { return this.queue.splice(0) } },
      executionDeadlineAt: now + executionBudgetMs,
      runId: run.id,
      clientContract: run.clientContract,
      attempt: Number.isInteger(run.checkpoint?.attempt) ? run.checkpoint.attempt : 0,
      resume: body?.resume === true,
      checkpoint: run.checkpoint || null,
      effects,
      completedSteps: typeof effects?.list === 'function' ? effects.list(run.id).filter(step => step.state === 'completed').map(step => step.key) : [],
      uncertainSteps: typeof effects?.list === 'function' ? effects.list(run.id).filter(step => step.state === 'uncertain').map(step => step.key) : [],
      getCheckpoint() { return runContext.checkpoint },
      saveCheckpoint(patch = {}) {
        const updated = store.saveCheckpoint(run.id, patch)
        runContext.checkpoint = updated.checkpoint
        return updated.checkpoint
      },
    }
    Object.assign(runContext.steering,supplementChannel({
      get:()=>store.get(run.id),save:patch=>runContext.saveCheckpoint(patch),notify:supplements.notify,root:workspaceScope(),
      authorized:current=>current.status==='running' && !current.stopRequestedAt &&
        current.checkpoint.attempt===runContext.attempt && executions.get(run.id)?.body.__runContext===runContext &&
        (context.automaticRecovery ? current.continuityActor==='host' && belongs(current,'host',scopeKey(workspaceScope())) :
          supplements.owns(current,context)),
    }))
    if (effects && run.continuityActor && !run.clientContract && !run.checkpoint?.team) {
      runContext.roundRetry = {
        read: () => store.get(run.id)?.roundRetry,
        canRetry() {
          if (context.automaticRecovery) return false
          const journal = effects.inspect(run.id)
          const last = journal.ok && journal.steps.at(-1)
          return !!last && !journal.steps.some(step => step.turn === last.turn && step.result?.isError !== false)
        },
        guard(turn, digest, attempt) {
          const current = store.get(run.id)
          const cp = current?.checkpoint
          const prior = current?.roundRetry
          if (!identities.resolve(runContext.executionIdentity) || current.stopRequestedAt ||
              !belongs(current, run.continuityActor, scopeKey(workspaceScope())) ||
              cp?.checkpointKind !== 'model_request' || cp.turn !== turn || cp.historyDigest !== digest ||
              cp.historySnapshot?.turn !== turn || !cp.completedSteps?.length ||
              !cp.historySnapshot.messages?.some(m => m.role === 'tool') ||
              (prior?.turn === turn ? prior.attempt !== attempt : attempt !== 0) ||
              checkpointBlockReason(current, effects)) return false
          // Automatic recovery has no fresh device credentials. It must not
          // replay an outstanding POST or authorize a new route.
          if (context.automaticRecovery) return !attempt && current.backgroundRecovery.enabled
          return (!attempt || !current.approvalRequired) && continuityActor(context) === current.continuityActor
        },
        save(roundRetry) {
          if (!identities.resolve(runContext.executionIdentity)) throw new Error('当前执行已停止或过期。')
          store.update(run.id, {roundRetry})
        },
      }
    }
    return {
      runId: run.id,
      body: {
        ...body,
        // Internal-only context: run-api strips persisted request details and
        // this object never crosses the public JSON boundary.
        __runContext: runContext,
      },
      context: { headers: context.headers || {}, socket: context.socket || {} },
      close: null,
      stopRequested: false,
    }
  }

  const enqueue = (run, body, context = {}, prepare = null) => {
    if (TERMINAL.has(run.status) || executions.has(run.id)) return run
    let control
    try {
      prepare?.()
      control = makeControl(run, body, context)
      identities.mint(run, control)
    } catch (error) {
      // The durable receipt exists, but no execution has been admitted yet.
      // Retain its identity and release admission only through a durable terminal
      // update; failed persistence must still throw rather than fabricate success.
      const settled = finish(run.id, 'failed', { reason: 'execution_setup_failed', message: String(error?.message || error) })
      if (!settled || !TERMINAL.has(settled.status)) throw error
      return settled
    }
    executions.set(run.id, control)
    queueMicrotask(() => start(control))
    return run
  }

  const finish = (runId, status, data = {}) => {
    const control = executions.get(runId)
    identities.revoke(control)
    let current = store.get(runId)
    if (!current || TERMINAL.has(current.status)) return current
    if (status !== 'stopped' && current.checkpoint?.supplements?.some(row=>row.state==='change')) {
      status = 'interrupted'
      data = {reason:'supplement_change',resumeUnavailable:true,message:'目标已变化，原任务已暂停。请核对后重新规划。'}
    }
    if (status === 'interrupted' && recovery.trySchedule(current, data.reason)) return store.get(runId)
    current = supplements.settle(current)
    // 插话进来时引擎已过最后一轮：必须在终态事件之前留痕，前端收到终态就收尾了，排在后面等于没说。
    const leftover = control?.body?.__runContext?.steering?.take?.() || []
    if (leftover.length) { try { append(current, 'steer_unused', { count: leftover.length }) } catch {} }
    const failureText = String(data.message || data.error || current.error || '')
    const resumableFailure = status === 'failed'
      && !!current.checkpoint?.historySnapshot
      && /截断|超长|timeout|timed out|超时|fetch failed|连接|网络/i.test(failureText)
    // 天团内容门禁失败明确标成"这次别续跑"：检查点里存的是同一批阶段结果，重放只会得到同一条复核意见。
    const gateBlocked = status === 'failed' && data?.resumeUnavailable === true
    const updated = store.update(runId, {
      status,
      ...(status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
      ...(status === 'failed' ? { failedAt: new Date().toISOString(), error: data.message || 'run_failed' } : {}),
      ...(status === 'stopped' ? { stoppedAt: new Date().toISOString() } : {}),
      ...(status === 'interrupted' ? { interruptedAt: new Date().toISOString(), error: null,
        pauseReason: data.reason || 'interrupted', pauseMessage: data.message || null,
        resumeAvailable: data.resumeUnavailable !== true && !!current.checkpoint?.historySnapshot } : {}),
      ...(status === 'failed' ? { resumeAvailable: current.resumeAvailable === true || resumableFailure } : {}),
      ...(['failed', 'stopped'].includes(status) && !gateBlocked && (current.checkpoint?.team?.launchId || current.checkpoint?.team?.general) ? { resumeAvailable: true } : {}),
      ...(gateBlocked ? { resumeAvailable: false } : {}),
    })
    append(updated, status, data)
    const observability = deriveRunObservability(updated, eventLog.readAfter(runId, 0))
    const finished = store.update(runId, { observability })
    try { onRunFinished?.(finished) }
    catch { store.update(runId, { learningIntake: { state: 'failed', reason: 'candidate_write_failed' } }) }
    return store.get(runId)
  }

  const start = async control => {
    const initial = store.get(control.runId)
    if (!initial || TERMINAL.has(initial.status)) return
    if (control.stopRequested) {
      finish(initial.id, 'stopped', { reason: 'stopped_before_start' })
      executions.delete(initial.id)
      return
    }

    const running = store.update(initial.id, { status: 'running', startedAt: new Date().toISOString() })
    append(running, 'run_started', { status: 'running' })
    let sawError = null
    let sawPause = null
    const io = createExecutionIo({
      headers: control.context.headers,
      socket: control.context.socket,
      onEvent(type, data) {
        // Publish the terminal event only after persistence/cleanup completes.
        if (type === 'interrupted') { sawPause = data; return }
        const current = store.get(running.id)
        append(current || running, type, data)
        if (type === 'error') sawError = data
      },
    })
    control.close = io.close

    if (control.stopRequested) io.close()
    try {
      await executeChat(io.req, io.res, control.body)
      if (!io.res.writableEnded) io.res.end()
      const current = store.get(running.id)
      if (control.stopRequested || current?.status === 'stopping') {
        finish(running.id, 'stopped', { reason: 'user_stop' })
      } else if (sawError || io.res.statusCode >= 400) {
        const message = sawError?.message || sawError?.error || `HTTP ${io.res.statusCode}`
        finish(running.id, 'failed', { message })
      } else if (sawPause) {
        try { onSessionUpdated?.({ run: current || running }) } catch {}
        append(current || running, 'session_updated', { sessionId: running.sessionId })
        finish(running.id, 'interrupted', sawPause)
      } else {
        // executeChat 返回时，聊天 JSONL 已经完成本轮写入；先通知前端刷新历史，再发布 Run 终态。
        // 这样会话记录不会等到下一次手动刷新或列表缓存自然过期才出现。
        const committed = store.get(running.id)
        try { onSessionUpdated?.({ run: committed || running }) } catch {}
        append(committed || running, 'session_updated', { sessionId: running.sessionId })
        const candidate = committed || running
        const delivery = candidate.clientContract && (!checkRunDelivery || candidate.checkpoint?.taskStages?.v !== 2)
          ? null : await checkRunDelivery?.(candidate)
        if (control.stopRequested || store.get(running.id)?.status === 'stopping') {
          finish(running.id, 'stopped', { reason: 'user_stop' })
          return
        }
        if (candidate.clientContract && delivery?.complete !== false
            && (delivery?.complete !== true || delivery?.clientVerified !== true)) {
          finish(running.id, 'interrupted', { reason: 'task_stage_state', message: '缺少客户端交付检查点或终检结果，请重新建任务。', resumeUnavailable: true })
          return
        }
        if (delivery?.complete === false && delivery.reason?.startsWith('task_stage_')) {
          finish(running.id, 'interrupted', { reason: delivery.reason, message: delivery.message,
            resumeUnavailable: delivery.reason !== 'task_stage_changed' && delivery.reason !== 'task_stage_incomplete' })
        } else if (delivery?.complete === false) {
          finish(running.id, 'failed', { reason: 'delivery_unverified', message: delivery.message || '文件改动尚未验证，任务未完成。' })
        } else {
          finish(running.id, 'completed', candidate.clientContract ? { message: delivery.message } : {})
        }
      }
    } catch (error) {
      const current = store.get(running.id)
      if (control.stopRequested || current?.status === 'stopping') {
        finish(running.id, 'stopped', { reason: 'user_stop' })
      } else {
        finish(running.id, 'failed', { message: String(error?.message || error),
          resumeUnavailable: error?.resumeUnavailable === true })
      }
    } finally {
      identities.revoke(control)
      executions.delete(running.id)
    }
  }

  const manager = {
    supplements,
    receipts: createMessageReceipts(store, continuityActor, () => scopeKey(workspaceScope())),
    control(body, context) {
      return runControl(manager, body, context, continuityActor, () => scopeKey(workspaceScope()))
    },
    create(body, context = {}) {
      if (!body?.sessionId) throw Object.assign(new Error('sessionId_required'), { code: 'invalid_request' })
      if (!body?.clientRequestId) throw Object.assign(new Error('clientRequestId_required'), { code: 'invalid_request' })
      let active = store.findActiveBySession(body.sessionId)
      // 2026-10-22 修正：只有"本进程没在跑"且"超过 10 分钟没更新"才当陈旧。
      // 上一版用 90 秒硬阈值，会把正在出片/长工具调用的活运行误判成尸体（别人装机后一直报 session_busy）。
      if (active) {
        const at = Date.parse(String(active.updatedAt || active.startedAt || 0));
        const live = executions.has(active.id);
        const stale = !live && (!Number.isFinite(at) || Date.now() - at > 10 * 60_000);
        if (stale) {
          try {
            store.update(active.id, { status: 'interrupted', phase: 'interrupted', error: 'stale_run', updatedAt: new Date().toISOString() });
            console.log(`[run] 陈旧运行自愈 ${active.id.slice(0, 8)} → interrupted（${Math.round((Date.now() - at) / 1000)}s 未更新，本进程未持有）`);
          } catch {}
          active = null;
        }
      }
      if (active) {
        if (active.clientRequestId === body.clientRequestId) return active
        throw Object.assign(new Error('session_busy'), {
          code: 'session_busy',
          activeRunId: active.id,
          activeStatus: active.status,
          activeSince: active.updatedAt || active.startedAt || null,
          activePreview: String(active.input?.messagePreview || active.messagePreview || '').slice(0, 80),
          live: executions.has(active.id),
        })
      }

      const existing = store.list().find(run => run.sessionId === body.sessionId && run.clientRequestId === body.clientRequestId)
      if (existing) return existing
      const voiceTaskAdmission = admitVoiceRun(store.readAdmissionSnapshot(), context)
      const run = store.create({ ...body, voiceTaskAdmission, motherIdentityEligible: isMotherExecutionCandidate(body) && !voiceTaskAdmission,
        continuityActor: !body.workflow && !body.origin && !voiceTaskAdmission ? continuityActor(context) : null,
        ownerId: instanceId, backgroundRecovery: newRecoveryPolicy(workspaceScope(), body.backgroundRecovery !== false) })
      return enqueue(run, body, context, () => effects?.initialize?.(run.id))
    },
    get(runId) { return store.get(runId) },
    resolveExecutionIdentity(source) { return identities.resolve(source) },
    // 网页直连对话的短时身份（2026-10-19）：没有 run，但同样受时钟/工作区/截止校验
    mintChatIdentity(opts) { return identities.mintChat(opts) },
    list() { return store.list() },
    listAsync() { return store.listAsync() },
    listActivity() { return store.listActivity() },
    readAfter(runId, after) { return eventLog.readAfter(runId, after) },
    readAfterAsync(runId, after) { return eventLog.readAfterAsync(runId, after) },
    /** 末序号：轻量查询，不读整条事件流（客户端刷新后问"这轮完没完、从哪接"用） */
    lastSeq(runId) { return typeof eventLog.lastSeq === 'function' ? eventLog.lastSeq(runId) : 0 },
    subscribe(runId, listener) { return eventLog.subscribe(runId, listener) },
    steer(runId, message) {
      const run = store.get(runId)
      if (!run) throw Object.assign(new Error('run_not_found'), { code: 'run_not_found' })
      const text = typeof message === 'string' ? message.trim() : ''
      if (!text || text.length > 4000) throw Object.assign(new Error('invalid_message'), { code: 'invalid_request' })
      const control = executions.get(runId)
      const steering = control?.body?.__runContext?.steering
      if (TERMINAL.has(run.status) || run.status === 'stopping' || control?.stopRequested || !steering)
        throw Object.assign(new Error('run_not_steerable'), { code: 'run_not_steerable', status: run.status })
      if (typeof steering.sink === 'function') steering.sink(text)
      else steering.queue.push(text)
      append(run, 'steer_queued', { length: text.length })
      return store.get(runId)
    },
    stop(runId) {
      const run = store.get(runId)
      if (!run) throw Object.assign(new Error('run_not_found'), { code: 'run_not_found' })
      if (TERMINAL.has(run.status)) return run
      recovery.cancel(runId)
      const control = executions.get(runId)
      if (control?.stopRequested) return store.get(runId)
      if (control) control.stopRequested = true
      identities.revoke(control)
      const stopping = store.update(runId, { status: 'stopping', stopRequestedAt: new Date().toISOString() })
      if (control?.close) control.close()
      else if (!control) finish(runId, 'stopped', { reason: 'execution_missing' })
      return stopping
    },
    // 2026-11-18：重启后一起续会把机器再次拖垮（新电脑四五个会话卡死→重启→全部续上→又卡死）。
    // autoResume=false 时全部留给手动继续；否则最多续 batch 个，彼此错开 staggerMs。
    recover({ autoResume = true, batch = Infinity, staggerMs = 0, onAutoResume = null } = {}) {
      const stoppingIds = new Set(store.list().filter(run => run.status === 'stopping').map(run => run.id))
      const orphaned = store.markOrphanedInterrupted(instanceId)
      let scheduled = 0
      return orphaned.map(run => {
        if (run.stopRequestedAt || stoppingIds.has(run.id)) {
          supplements.settle(run)
          const stopped = store.update(run.id, { status: 'stopped', resumeAvailable: false, error: null, stoppedAt: new Date().toISOString() })
          append(stopped, 'stopped', { reason: 'user_stop_before_restart' })
          return stopped
        }
        if (run.backgroundRecovery?.enabled && (!autoResume || scheduled >= batch)) return recovery.hold(run, autoResume ? 'restart_batch_limit' : 'restart_loop')
        if (recovery.trySchedule(run, 'server_restarted', { delayMs: 1000 + scheduled * staggerMs })) { scheduled++; onAutoResume?.(); return store.get(run.id) }
        supplements.settle(run,'重启后缺少安全续办条件，未重新投递。')
        append(run, 'interrupted', { reason: 'server_restarted' })
        return store.update(run.id, { observability: deriveRunObservability(run, eventLog.readAfter(run.id, 0)) })
      })
    },
    resume(runId, context = {}) {
      const current = store.get(runId)
      if (!current) throw Object.assign(new Error('run_not_found'), { code: 'run_not_found' })
      if (current.checkpoint?.supplements?.some(row=>row.state==='change'))
        throw Object.assign(new Error('resume_unavailable'), {code:'resume_unavailable'})
      if (current.continuityActor && !context.automaticRecovery) {
        if (!belongs(current, continuityActor(context), scopeKey(workspaceScope())))
          throw Object.assign(new Error('run_not_found'), { code:'run_not_found' })
        if (current.stopRequestedAt || current.approvalRequired || !['failed','interrupted'].includes(current.status) ||
            (context.expectedAttempt !== undefined && current.checkpoint?.attempt !== context.expectedAttempt) ||
            (context.expectedUpdatedAt !== undefined && current.updatedAt !== context.expectedUpdatedAt) ||
            (context.controlKey && current.controlKeys?.includes(context.controlKey)) || checkpointBlockReason(current, effects))
          throw Object.assign(new Error('resume_unavailable'), { code:'resume_unavailable' })
      }
      if (TERMINAL.has(current.status) && !current.resumeAvailable) return current
      if (!current.resumeAvailable) throw Object.assign(new Error('resume_unavailable'), { code: 'resume_unavailable' })
      if (store.findActiveBySession(current.sessionId)) throw Object.assign(new Error('session_busy'), { code: 'session_busy', activeRunId: store.findActiveBySession(current.sessionId).id })
      const request = current.request
      if (!request?.message && !current.input?.messagePreview) throw Object.assign(new Error('resume_request_missing'), { code: 'resume_unavailable' })
      const voiceTaskAdmission = admitVoiceRun(store.readAdmissionSnapshot(), context, current)
      const checkpoint = current.checkpoint || {}
      recovery.cancel(runId)
      const nextAttempt = Number.isInteger(checkpoint.attempt) ? checkpoint.attempt + 1 : 1
      const queued = store.update(runId, {
        ...(context.controlKey ? { controlKeys:[...(current.controlKeys || []),context.controlKey] } : {}),
        status: 'queued',
        ...(voiceTaskAdmission ? { voiceTaskAdmission } : {}),
        ownerId: instanceId,
        resumeAvailable: false,
        error: null,
        pauseReason: null,
        pauseMessage: null,
        interruptedAt: null,
        failedAt: null,
        completedAt: null,
        observability: null,
        stopRequestedAt: null,
        checkpoint: { ...checkpoint, phase: 'resuming', step: 'resume', attempt: nextAttempt, updatedAt: new Date().toISOString() },
      })
      const body = {
        ...(request || {}),
        message: request?.message || current.input?.messagePreview || '',
        sessionId: current.sessionId,
        clientRequestId: current.clientRequestId,
        stream: true,
        resume: true,
      }
      return enqueue(queued, body, context, () => append(queued, 'resumed', { attempt: nextAttempt, from: checkpoint.step || 'unknown' }))
    },
    disableRecovery(runId) { return recovery.disable(runId) },
    dispose() { identities.dispose(); recovery.dispose() },
  }
  recovery = createBackgroundRecovery({ store, effects, workspaceScope, instanceId, append, scheduleRecovery,
    onBlocked:run=>supplements.settle(run,'自动接续已暂停，未重新投递。'),
    resume: id => manager.resume(id, { automaticRecovery: true }) })
  return manager
}
