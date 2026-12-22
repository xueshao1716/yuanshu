export function dayItems(tasks, now = new Date()) {
  const date = [now.getFullYear(), now.getMonth()+1, now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  return tasks.flatMap(t => {
    if (t.running) return []
    const ran = !!t.lastRun && new Date(t.lastRun).toDateString() === now.toDateString()
    const scheduled = t.state === 'active' && (t.type === 'daily' ||
      (t.type === 'weekly' && t.day === (now.getDay() || 7)) ||
      (t.type === 'once' && t.date === date))
    return ran || scheduled ? [{ ...t, ran }] : []
  }).sort((a,b) => String(a.at).localeCompare(String(b.at)))
}
