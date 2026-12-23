import { useState, useSyncExternalStore } from 'react'
import HomeAtmosphere from './HomeAtmosphere'

const portrait = new URL('../theme/scenes/star-tide-portrait.webp', import.meta.url).href
const mobile = window.matchMedia('(max-width: 599px) and (orientation: portrait)')
const isVertical = () => mobile.matches
function watchOrientation(notify: () => void) {
  mobile.addEventListener('change', notify)
  return () => mobile.removeEventListener('change', notify)
}

export default function HomeArtwork({ wide, living, depth }: {
  wide: string; living: boolean; depth: boolean
}) {
  const [fallback, setFallback] = useState(false)
  // 旋转时 picture 候选加载失败可能静默保留旧图。让主图和遮罩共用一次选择。
  const vertical = useSyncExternalStore(watchOrientation, isVertical)
  const showPortrait = depth && vertical && !fallback
  const src = showPortrait ? portrait : wide

  return <div className="ys-sky" data-depth={depth ? (showPortrait ? 'responsive' : 'wide') : undefined}>
    <img key={src} src={src} alt="" fetchPriority="high" onError={e => {
      e.currentTarget.hidden = true
      if (showPortrait) setFallback(true)
    }}/>
    {living && <HomeAtmosphere/>}
  </div>
}
