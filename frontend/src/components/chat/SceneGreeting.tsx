import { useEffect, useState } from 'react'

const date = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })

export default function SceneGreeting() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const hour = now.getHours()
  const greeting = hour < 5 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好'
  return (
    <div className="scene-greeting">
      <time dateTime={now.toISOString()}>{date.format(now)}</time>
      <h1>{greeting}<span>，</span>小语在这里</h1>
    </div>
  )
}
