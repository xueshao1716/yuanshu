import { useEffect, useRef } from 'react'
import { useCompanionContext } from './xiaoyu/CompanionProvider'
import '../theme/home-atmosphere.css'

type NetworkInfo = Partial<EventTarget> & { saveData?: boolean }

// 固定落点，重渲染或切换状态时不重新撒点。
const glints = [[14, 15], [31, 8], [39, 23], [47, 17], [52, 5], [56, 29],
  [61, 13], [66, 21], [74, 6], [84, 11], [92, 25], [96, 16]]

export default function HomeAtmosphere() {
  const { tide } = useCompanionContext().emotion
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const layer = ref.current!
    const { connection } = navigator as Navigator & { connection?: NetworkInfo }
    let inView = typeof IntersectionObserver === 'undefined'
    const sync = () => {
      layer.toggleAttribute('data-active', inView && !document.hidden && !connection?.saveData)
    }
    const observer = inView ? null : new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting
      sync()
    })
    observer?.observe(layer)
    document.addEventListener('visibilitychange', sync)
    connection?.addEventListener?.('change', sync)
    sync()
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      connection?.removeEventListener?.('change', sync)
    }
  }, [])

  return <span ref={ref} className="ys-atmosphere" aria-hidden="true" data-tide={tide.tone} style={tide.style}>
    {glints.map(([x, y], i) => <i key={x} style={{ left: x + '%', top: y + '%', animationDelay: -i * .7 + 's' }} />)}
  </span>
}
