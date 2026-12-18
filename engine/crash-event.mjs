import { createHash } from 'node:crypto'

// crash.log 是追加日志。时间是记录机器本地时间，兼容中文区域的一位数月、日。
export function latestCrash(tail, now) {
  const matches = [...tail.matchAll(/^(?:\[(\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]\d{1,2}:\d\d:\d\d)\]\s*)?(\[exit\]|uncaughtException(?:\([^)\n]*\))?:)/gim)]
  const last = matches.at(-1)
  if (!last) return null
  const time = m => Date.parse(m?.[1]?.replaceAll('-','/').replace('T',' '))
  const at = time(last)
  if (Number.isFinite(at) && (now - at > 86400000 || at - now > 300000)) return null
  const body = m => tail.slice(m.index + m[0].length - m[2].length).trim()
  const exit = last[2].toLowerCase() === '[exit]'
  const line = body(last).split(/\r?\n/)[0]
  const code = exit ? Number(line.match(/\bcode=(-?\d+)/)?.[1]) : null
  if (exit && (!Number.isInteger(code) || code === 0)) return null
  const prev = matches.at(-2)
  const elapsed = at - time(prev)
  const paired = code === 1 && /^uncaughtException\(exit\//i.test(prev?.[2]) && elapsed >= 0 && elapsed <= 5000
  const caller = exit ? line.match(/\bcaller=(at .+)/)?.[1] : ''
  const inline = caller ? caller.split(' <- ').map(frame => '    ' + frame).join('\n') : ''
  const stack = (!exit ? body(last) : paired ? body(prev) : inline).split(/\r?\n\[/)[0]
  const eventId = createHash('sha256').update(tail.slice(last.index).split(/\r?\n/)[0]).digest('hex')
  const summary = !exit || paired ? stack.split('\n')[0].slice(0,160) : line.slice(0,160)
  const uptimeSec = exit ? line.match(/\buptime=(\d+)s\b/)?.[1] : null
  return { kind:'crash', code, eventId, occurredAt:Number.isFinite(at) ? at : null, summary,
    uptimeSec:uptimeSec == null ? null : Number(uptimeSec),
    ...(stack ? {stack:stack.slice(0,1200)} : {context:tail.slice(last.index).split(/\r?\n/)[0].slice(0,700)}) }
}
