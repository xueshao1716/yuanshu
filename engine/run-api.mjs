import { randomUUID } from 'node:crypto'
const TERMINAL = new Set(['completed', 'failed', 'stopped', 'interrupted'])
import { publicRecovery } from './run-recovery.mjs'
import { deriveRunTitle } from './run-title.mjs'

function createdMsOf(run) {
  const ms = Date.parse(String(run?.createdAt || ''))
  return Number.isFinite(ms) ? ms : undefined
}

/** 顶层 title；老 run 没存过就按同一套规则从消息预览/来源推一个（不猜，只用记录里有的）。 */
function safeTitle(run) {
  if (!run) return ''
  const stored = String(run.title || '').trim()
  if (stored) return stored
  return deriveRunTitle({ message: run?.input?.messagePreview || '', surface: run?.surface, at: createdMsOf(run) })
}

function publicRun(run) {
  if (!run) return run
  const { request, continuityActor, controlKeys, roundRetry, ...safe } = run
  safe.title = safeTitle(run)
  if (safe.backgroundRecovery) safe.backgroundRecovery = publicRecovery(safe.backgroundRecovery)
  if (safe.checkpoint && typeof safe.checkpoint === 'object') {
    const { historySnapshot, supplements, team, ...checkpoint } = safe.checkpoint
    if (team) checkpoint.team = { launchId: team.launchId }
    if (Array.isArray(checkpoint.toolPlan)) {
      checkpoint.toolPlan = checkpoint.toolPlan.map(step => {
        if (!step || typeof step !== 'object') return step
        const { args, ...publicStep } = step
        return publicStep
      })
    }
    safe.checkpoint = checkpoint
  }
  return safe
}
import { buildRunSnapshot, summarizeRun } from './run-observability.mjs'
import { buildWorkExplanation } from './work-explanation.mjs'

function cursorFrom(req, url) {
  const query = Number.parseInt(url?.searchParams?.get('after') || '0', 10)
  const header = Number.parseInt(String(req?.headers?.['last-event-id'] || '0'), 10)
  return Math.max(Number.isFinite(query) ? query : 0, Number.isFinite(header) ? header : 0, 0)
}

function writeEvent(res, event) {
  res.write(`id: ${event.seq}\n`)
  res.write(`event: ${event.type}\n`)
  res.write(`data: ${JSON.stringify(event)}\n\n`)
}

function lastSeqOf(manager, runId) {
  // 2026-10-25：原来这里把整条事件流读一遍只为了拿最后一个 seq——一个"完没完"的查询
  // 要付 O(全部事件) 的代价。事件日志本来就维护了 lastSeqByRun，直接用。
  if (typeof manager?.lastSeq === 'function') return Number(manager.lastSeq(runId)) || 0
  if (typeof manager?.readAfter !== 'function') return 0
  const events = manager.readAfter(runId, 0)
  return Array.isArray(events) ? (events.at(-1)?.seq || 0) : 0
}

export function createRunApi({ manager, json, readContext = null, readDeliveries = null }) {
  const deliveryView = async (run, events) => {
    try { return { deliveries: await readDeliveries?.(run, events) || [] } }
    catch { return { deliveries: [], deliveriesUnavailable: true } }
  }
  // explain 记忆（2026-09-20）：/api/run/overview 冷启 8.9s，大头是对每个可见 run 重算 explain
  //（readContext 要读上下文）。同一 run 的同一末序号（lastSeq）结果不变，直接复用。
  const explainCache = new Map()
  const explain = async (run, events) => {
    const lastSeq = Array.isArray(events) && events.length ? (events[events.length - 1]?.seq || 0) : 0
    const key = `${run && run.id}:${run?.status || ''}:${run?.updatedAt || ''}:${lastSeq}`
    const hit = explainCache.get(key)
    if (hit) return hit
    let context = {}
    try { context = await readContext?.(run) || {} } catch { context = { unavailable: true } }
    const built = buildWorkExplanation(run, events, context)
    if (explainCache.size > 200) explainCache.clear()
    explainCache.set(key, built)
    return built
  }
  return {
    async overview(res, _req, url) {
      const sessionId = url?.searchParams?.get('session')
      const records = typeof manager.listAsync === 'function' ? await manager.listAsync() : manager.list?.() || []
      const runs = records.filter(run => !sessionId || run.sessionId === sessionId)
      // Select from metadata first: never parse every historical event log just
      // to show eight recent runs. Health counts still cover the full list.
      const selection = buildRunSnapshot(runs)
      const visibleIds = new Set([...selection.active, ...selection.recent].map(run => run.id))
      const eventsByRun = new Map()
      for (const id of visibleIds) {
        // Give health checks and streaming responses a turn between disk reads.
        await new Promise(resolve => setImmediate(resolve))
        eventsByRun.set(id, typeof manager.readAfterAsync === 'function' ? await manager.readAfterAsync(id, 0) : manager.readAfter(id, 0))
      }
      const snapshot = buildRunSnapshot(runs, eventsByRun)
      const sources = new Map(runs.map(run => [run.id, run]))
      const visible = new Map([...snapshot.active, ...snapshot.recent].map(run => [run.id, run]))
      await Promise.all([...visible.values()].map(async run => {
        const source = sources.get(run.id), events = eventsByRun.get(run.id)
        // 概览里也要能看出「是哪件事」：新 run 用存下的 title，老 run 按同一套规则推导。
        run.title = safeTitle(source)
        run.explanation = await explain(source, events)
        Object.assign(run, await deliveryView(source, events))
      }))
      return json(res, 200, snapshot)
    },
    receipt(res, body, req) {
      const result = manager.receipts.lookup(body, { headers:req?.headers, socket:req?.socket })
      return json(res, result.status, result.data)
    },
    async create(res, body, req = null) {
      const context = { headers:req?.headers, socket:req?.socket }
      const dispatch = async () => {
        if (body?.continuity === true && manager.control) {
          const control = await manager.control(body, context)
          if (control) return { status:200, data:{control} }
        }
        const run = manager.create(body, context)
        return { status:202, data:{runId:run.id, sessionId:run.sessionId, status:run.status, lastSeq:0} }
      }
      try {
        const result = String(body?.clientRequestId || '').startsWith('msg1-')
          ? await manager.receipts.submit(body, context, dispatch) : await dispatch()
        return json(res, result.status, result.data)
      } catch (error) {
        if (error?.code === 'session_busy') {
          return json(res, 409, { error: 'session_busy', activeRunId: error.activeRunId })
        }
        if (error?.code === 'invalid_request') return json(res, 400, { error: error.message })
        throw error
      }
    },
    async get(res, runId) {
      const run = manager.get(runId)
      if (!run) return json(res, 404, { error: 'run_not_found' })
      const events = manager.readAfter?.(runId, 0) || []
      return json(res, 200, { ...publicRun(run), ...summarizeRun(run, events), explanation: await explain(run, events), ...await deliveryView(run, events), lastSeq: events.at(-1)?.seq || 0 })
    },
    /**
     * 轻量状态：只问"这轮完没完、到第几号事件、多久没动"。
     *
     * 为什么需要它：`GET /api/runs/:id` 会把全部事件读出来做摘要与解释，刷新页面时
     * 光判断"还在跑还是已经完了"就要付这份代价。客户端真正需要的第一个答案是三选一：
     * ① done → 直接渲染已落盘的历史；② running → 从 lastSeq 往后接 SSE；
     * ③ 很久没动（idleMs 大）→ 提示"可能卡住了"。
     * 这里只读内存索引 + 末序号，常数代价，可以放心轮询。
     */
    state(res, runId) {
      const run = manager.get(runId)
      if (!run) return json(res, 404, { error: 'run_not_found' })
      const done = TERMINAL.has(run.status)
      const updatedAt = run.updatedAt || run.startedAt || run.createdAt || null
      const at = updatedAt ? Date.parse(updatedAt) : NaN
      const idleMs = Number.isFinite(at) ? Math.max(0, Date.now() - at) : null
      return json(res, 200, {
        runId,
        sessionId: run.sessionId || null,
        status: run.status || null,
        phase: run.phase || null,
        done,
        resumable: !!run.resumeAvailable,
        lastSeq: lastSeqOf(manager, runId),
        updatedAt,
        idleMs,
      })
    },
    events(res, req, url, runId) {
      const run = manager.get(runId)
      if (!run) return json(res, 404, { error: 'run_not_found' })
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      })

      let cursor = cursorFrom(req, url)
      let replaying = true
      const queued = []
      const send = event => {
        if (event.seq <= cursor || res.writableEnded) return
        writeEvent(res, event)
        cursor = event.seq
      }
      const unsubscribe = manager.subscribe(runId, event => {
        if (replaying) queued.push(event)
        else send(event)
      })
      for (const event of manager.readAfter(runId, cursor)) send(event)
      replaying = false
      for (const event of queued) send(event)

      const latest = manager.get(runId)
      if (TERMINAL.has(latest?.status)) {
        unsubscribe()
        res.end()
        return
      }
      // 2026-11-11：心跳 20s → 5s。公网域名走 cloudflared 隧道，移动网络会把响应体
      // 攒在缓冲区——手机端"字出完了状态还挂 20 秒"就是等下一记 ping。心跳快 4 倍，
      // 最坏等待从 20s 降到 5s；SSE 本身开销极小（一行注释），不值得为省这点字节让用户干等。
      const heartbeat = setInterval(() => {
        if (!res.writableEnded) res.write(': ping\n\n')
      }, 5_000)
      heartbeat.unref?.()
      const close = () => {
        clearInterval(heartbeat)
        unsubscribe()
        if (!res.writableEnded) res.end()
      }
      req.once('close', close)
    },
    disableRecovery(res, runId) {
      try { return json(res, 200, publicRun(manager.disableRecovery(runId))) }
      catch (error) {
        if (error?.code === 'run_not_found') return json(res, 404, { error: 'run_not_found' })
        throw error
      }
    },
    supplement(res, body, req, check = false) {
      let result
      try { result = manager.supplements.submit(body,{headers:req?.headers,socket:req?.socket},check) }
      catch { return json(res,503,{error:'receipt_unknown'}) }
      return json(res,result.status,result.data)
    },
    steer(res, runId, body, req) {
      try {
        const run = manager.get(runId)
        if (!manager.supplements.owns(run,{headers:req?.headers,socket:req?.socket}))
          return json(res,403,{error:'not_owner'})
        if (body?.files?.length || body?.images?.length || (body?.sessionId && body.sessionId!==run.sessionId) ||
            (body?.attempt ?? 0)!==run.checkpoint?.attempt) return json(res,409,{error:'invalid_target'})
        const result = manager.supplements.submit({runId,sessionId:run.sessionId,attempt:run.checkpoint.attempt,
          id:runId+':'+randomUUID(),sequence:Date.now(),message:body?.message,files:[]},req)
        if (result.status!==200) return json(res,result.status,result.data)
        return json(res, 202, publicRun(manager.get(runId)))
      } catch (error) {
        if (error?.code === 'run_not_found') return json(res, 404, { error: 'run_not_found' })
        if (error?.code === 'invalid_request') return json(res, 400, { error: 'invalid_message', expected: '非空字符串 message，最多 4000 字' })
        if (error?.code === 'run_not_steerable') return json(res, 409, { error: 'run_not_steerable', status: error.status })
        throw error
      }
    },
    stop(res, runId) {
      try {
        return json(res, 200, publicRun(manager.stop(runId)))
      } catch (error) {
        if (error?.code === 'run_not_found') return json(res, 404, { error: 'run_not_found' })
        throw error
      }
    },
    resume(res, runId, req = null) {
      try {
        const run = manager.resume(runId, { headers: req?.headers, socket: req?.socket })
        return json(res, 200, { ...publicRun(run), lastSeq: lastSeqOf(manager, runId) })
      } catch (error) {
        if (error?.code === 'run_not_found') return json(res, 404, { error: 'run_not_found' })
        if (error?.code === 'resume_unavailable') return json(res, 409, { error: 'resume_unavailable' })
        if (error?.code === 'session_busy') return json(res, 409, { error: 'session_busy', activeRunId: error.activeRunId })
        throw error
      }
    },
  }
}
