import { useState, useSyncExternalStore } from 'react'
import HomeAtmosphere from './HomeAtmosphere'
import { sceneArt, type Scene } from '../theme/scene'

const portraits = {
  coast: {
    ink: new URL('../theme/scenes/star-tide-portrait.webp', import.meta.url).href,
    photo: new URL('../theme/scenes/coast-photo-portrait.webp', import.meta.url).href,
  },
  reading: {
    ink: new URL('../theme/scenes/window-reading-portrait.webp', import.meta.url).href,
    photo: new URL('../theme/scenes/reading-photo-portrait.webp', import.meta.url).href,
  },
}
const mobile = window.matchMedia('(max-width: 599px) and (orientation: portrait)')
const isVertical = () => mobile.matches
function watchOrientation(notify: () => void) {
  mobile.addEventListener('change', notify)
  return () => mobile.removeEventListener('change', notify)
}

export default function HomeArtwork({ scene, living }: { scene: Scene; living: boolean }) {
  const wide = sceneArt(scene)
  const portrait = portraits[scene.scene][scene.style]
  const [fallback, setFallback] = useState(false)
  // 旋转时 picture 候选加载失败可能静默保留旧图。让主图和遮罩共用一次选择。
  const vertical = useSyncExternalStore(watchOrientation, isVertical)
  if (scene.pack) {
    const art = vertical ? scene.pack.mobile || wide : wide
    return <div className="ys-sky" data-pack-art="">
      {art && <img key={art} src={art} alt="" fetchPriority="high"/>}
    </div>
  }
  const showPortrait = living && vertical && !fallback
  const src = showPortrait ? portrait : wide

  return <div className="ys-sky" data-art={living ? scene.scene + '-' + scene.style : undefined}
    data-depth={living ? (showPortrait ? 'responsive' : 'wide') : undefined}>
    <img key={src} src={src} alt="" fetchPriority="high" onError={e => {
      e.currentTarget.hidden = true
      if (showPortrait) setFallback(true)
    }}/>
    {living && <HomeAtmosphere/>}
  </div>
}
