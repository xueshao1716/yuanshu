import { PortraitContext } from './useGallery'
import { useContext, useState } from 'react'
import type { useXiaoyuEmotion } from '../../lib/useXiaoyuEmotion'
import { ACTION_LABELS, type CompanionAction } from './companion-state.mjs'
import { galleryImage } from './widget-state.mjs'
import { portraitAssetUrl } from './portrait-asset.mjs'
import { Waterline, tideStyle } from './TideScene'

export function PortraitState({ action, emotion, compact = false, skin = 'portrait' }: {
  action: CompanionAction; emotion: ReturnType<typeof useXiaoyuEmotion>; compact?: boolean; skin?: string
}) {
  const selectedSkin = skin
  const shownAsset = { src: galleryImage(selectedSkin, useContext(PortraitContext), action) }
  const imageSrc = portraitAssetUrl(shownAsset.src)
  const [failed, setFailed] = useState('')
  const framed = ['portrait-studio', 'portrait-v2', 'portrait-gpt'].includes(selectedSkin)
    || (selectedSkin === 'portrait' && ['wave', 'lookaround', 'stretch'].includes(action))
  const Tag = compact ? 'span' : 'figure'
  return <Tag className={`companion-portrait${compact ? ' is-compact' : ''}`} style={compact ? tideStyle(emotion) : undefined}
    data-tide={emotion.tide.tone} data-action={action} data-skin={selectedSkin} data-framed={framed}>
    {failed === imageSrc ? <span className="xiaoyu-image-fallback">立绘暂不可用</span> :
      <img src={imageSrc} alt={`元枢 · ${ACTION_LABELS[action]}`} draggable={false} onError={() => setFailed(imageSrc)} />}
    {compact && <Waterline />}
  </Tag>
}
