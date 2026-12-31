type Health = { ok: boolean; version: string; instance: string; boot?: string }

export async function runningServer(): Promise<Health> {
  const response = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(4000) })
  const health = response.ok && await response.json()
  if (!health?.ok || !health.instance || !health.version) throw Error('无法核实当前服务，请稍后重试。')
  return health
}

// 系统信息会读到刚检出的磁盘版本。只认原目录的新进程；旧版无启动标识时至少要求版本变化。
export async function waitForRestart(previous: Health, expected?: string): Promise<string> {
  const deadline = Date.now() + 120000
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 2000))
    try {
      const health = await runningServer()
      const changed = previous.boot && health.boot ? health.boot !== previous.boot : health.version !== previous.version
      if (changed && health.instance === previous.instance && (!expected || health.version === expected)) return health.version
    } catch { /* 原进程退出后，等守护恢复服务 */ }
  }
  return ''
}
