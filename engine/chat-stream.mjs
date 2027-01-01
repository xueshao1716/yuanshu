// engine/chat-stream.mjs —— 聊天流：执行脱离 HTTP，刷新/断线不取消（2026-10-23）
//
// 问题：聊天执行绑在 HTTP 请求上，`req.on('close')` 就 abort → 刷新页面=取消任务。
// 做法（最小闭环）：
//   · 每轮对话一个 stream（按会话归并），每个 SSE 片段带 `id: seq` 存环形缓冲；
//   · 客户端断开只 detach，**不 abort**；显式停止 / 新轮次顶替才 abort；
//   · GET /api/chat/stream?session=<id>&after=<seq> 可重连补发，然后继续接实时流。
// 不落盘：进程重启后缓冲丢失，重连得到 running:false —— 前端据此提示"上一轮已中断"，不假装还在跑。
const MAX_EVENTS = 4000;
const MAX_BYTES = 4 * 1024 * 1024;

/**
 * 请求关闭时的处理。浏览器断开（刷新/切后台）只 detach，任务继续；
 * Run 管理器自己造的请求只会在「停止」时被关（run-manager io.close），那就必须真的 abort——
 * 否则停止要等模型把这一段自己说完（2026-11-18 真机等了 4 分多钟）。
 */
export function closeHandlerFor(stream, nativeRes, { ownedByRun = false } = {}) {
  return () => {
    stream.detach(nativeRes);
    if (ownedByRun) stream.abort('user_stop');
  };
}

export function createChatStreamHub() {
  const streams = new Map();

  function create(key) {
    const events = [];
    let bytes = 0;
    let seq = 0;
    let res = null;
    let closed = false;
    let terminalSent = false;
    const controller = new AbortController();
    const listeners = new Set();

    const trim = () => {
      while (events.length > MAX_EVENTS || bytes > MAX_BYTES) {
        const dropped = events.shift();
        if (!dropped) break;
        bytes -= dropped.size;
      }
    };
    const writeRaw = (target, chunk) => { try { if (target && !target.writableEnded) target.write(chunk) } catch {} };

    const stream = {
      key,
      get seq() { return seq },
      get done() { return closed },
      signal: controller.signal,
      /** 送一个 SSE 片段进流（自动编号、缓冲、转发） */
      feed(chunk) {
        if (closed) return;
        const text = String(chunk);
        if (!text) return;
        // sseWrite 分两次写 event/data，createSseWriter 一次写完整帧。不能匹配正文里的字样。
        if (/^event:[ \t]*(?:done|turn_end|interrupted|error|aborted|stopped|failed|completed)[ \t]*\r?$/m.test(text)) terminalSent = true;
        const size = Buffer.byteLength(text);
        seq += 1;
        const item = { seq, payload: `id: ${seq}\n${text}`, size };
        events.push(item);
        bytes += size;
        trim();
        for (const l of listeners) { try { l(item) } catch {} }
        writeRaw(res, item.payload);
      },
      attach(resRef, after = 0) {
        res = resRef;
        try {
          resRef.writeHead?.(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
          });
        } catch {}
        for (const e of events) if (e.seq > after) writeRaw(resRef, e.payload);
        return { seq, done: closed };
      },
      detach(resRef) { if (res && (!resRef || res === resRef)) res = null },
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      /** 旧执行器可能没发终态；已有终态或已取消时绝不补成功。 */
      finish() {
        if (closed) return;
        if (!terminalSent && !controller.signal.aborted) stream.feed('event: done\ndata: {"ok":true}\n\n');
        closed = true;
        try { res?.end() } catch {}
        res = null;
        streams.delete(key);
      },
      abort(reason = 'aborted') {
        if (!controller.signal.aborted) controller.abort({ code: reason });
      },
      /** 让 handleUnifiedChat 那种直接写 res 的代码走同一个流 */
      wrapResponse(nativeRes) {
        const wrapper = {
          get writableEnded() { return closed },
          headersSent: true,
          setHeader() {}, writeHead() { return wrapper }, flushHeaders() {},
          write(chunk) { stream.feed(chunk); return true },
          end() { stream.finish(); try { nativeRes?.end() } catch {} },
          on() { return wrapper }, once() { return wrapper }, removeListener() { return wrapper },
        };
        return wrapper;
      },
    };
    streams.set(key, stream);
    return stream;
  }

  return {
    create,
    get: (key) => streams.get(key) || null,
    has: (key) => streams.has(key),
    list: () => [...streams.keys()],
    abort: (key, reason) => streams.get(key)?.abort(reason),
    size: () => streams.size,
    summary: () => [...streams.values()].map((s) => ({ key: s.key, seq: s.seq, done: s.done })),
  };
}
