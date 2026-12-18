import { useState, useRef, useLayoutEffect } from 'react'
import { ImagePlus, Presentation, BookOpen, Smartphone, Film, Clapperboard, Workflow, Box, ShieldCheck } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import GeneratePanel from '../components/panels/GeneratePanel'
import VideoGeneratePanel from '../components/panels/VideoGeneratePanel'
import VideoPrompt from '../components/story/VideoPrompt'
import WorkshopView from '../components/views/WorkshopView'
import NovelStudioView from '../components/views/NovelStudioView'
import WanXiang from '../components/WanXiang'
import WorkshopUiBoard from '../components/WorkshopUiBoard'
import { StoryPanel } from './StoryWorkbench'
import Canvas from './Canvas'
import Scene3DTab from '../components/views/Scene3DTab'
import QualityPanel from '../components/views/QualityPanel'

// ── 专项工作台：出图 / 视频 / PPT / 小说 / 界面工坊 / 连续创作 / 无限画布 ──

type Tab = 'image' | 'video' | 'ppt' | 'novel' | 'ui' | 'story' | 'canvas' | 'scene3d' | 'quality'
const TABS: [Tab, typeof ImagePlus | typeof Film, string][] = [
  ['image', ImagePlus, 'AI 绘画'],
  ['video', Film, '视频工坊'],
  ['ppt', Presentation, 'PPT 生成'],
  ['novel', BookOpen, '小说工坊'],
  ['story', Clapperboard, '连续创作'],
  ['ui', Smartphone, '界面工坊'],
  ['canvas', Workflow, '对比台'],
  ['scene3d', Box, '3D 空间'],
  ['quality', ShieldCheck, '质检'],
]

export default function Workshop({ initialTab }: { initialTab?: Tab } = {}) {
  const [imagePrompt, setImagePrompt] = useState('')
  const [videoPrompt, setVideoPrompt] = useState('')
  const [videoSeconds, setVideoSeconds] = useState('10')
  const [videoFrame, setVideoFrame] = useState('16:9')
  const [tab, setTab] = useState<Tab>(() => {
    if (initialTab) return initialTab
    try {
      const saved = localStorage.getItem('pi_workshop_tab')
      if (saved === 'wanxiang' || saved === 'canvas') return 'image'
      return TABS.some(([key]) => key === saved) ? saved as Tab : 'image'
    } catch { return 'image' }
  })

  const chooseTab = (next: Tab) => {
    setTab(next)
    try { localStorage.setItem('pi_workshop_tab', next) } catch {}
  }

  const tabsRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    tabsRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab])

  return (
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto page-enter">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <PageHeader title="创作" description={tab === 'ppt' ? '生成 PPT 通常需要几分钟。' : undefined} />
        <div ref={tabsRef} data-slot="workshop-tabs" role="group" aria-label="创作类型"
          className="flex overflow-x-auto gap-4 sm:gap-6 mb-5 border-b border-pi-border-soft">
          {TABS.map(([k, Icon, label]) => (
            <button key={k} data-active={tab === k} aria-pressed={tab === k} onClick={() => chooseTab(k)}
              className="flex shrink-0 items-center gap-1.5 min-h-11 px-1 text-sm text-pi-dim hover:text-pi-text focus-visible:-outline-offset-2">
              <Icon className="w-4 h-4" strokeWidth={1.8} />
              {label}
            </button>
          ))}
        </div>

        {tab === 'canvas' && (
          <div className="flex flex-col h-[max(480px,calc(100dvh-200px))]">
            <Canvas bare />
          </div>
        )}
        {tab === 'scene3d' && <Scene3DTab />}
        {tab === 'image' && (
          <div className="workshop-media">
            <GeneratePanel onGenerated={() => {}} prompt={imagePrompt} onPromptChange={setImagePrompt} />
            <details className="border-t border-pi-border-soft">
              <summary className="py-3 text-sm text-pi-text cursor-pointer">万像人物与构图</summary>
              <WanXiang onUsePrompt={setImagePrompt} />
            </details>
          </div>
        )}
        {tab === 'video' && (
          <div className="workshop-media">
            <VideoGeneratePanel
              onGenerated={() => {}}
              prompt={videoPrompt}
              onPromptChange={setVideoPrompt}
              seconds={videoSeconds}
              onSecondsChange={setVideoSeconds}
              frame={videoFrame}
              onFrameChange={setVideoFrame}
            />
            <details className="border-t border-pi-border-soft">
              <summary className="py-3 text-sm text-pi-text cursor-pointer">镜头提示词</summary>
              <VideoPrompt
                onUsePrompt={setVideoPrompt}
                onSpecChange={({ seconds, frame }) => { setVideoSeconds(seconds); setVideoFrame(frame) }}
              />
            </details>
          </div>
        )}
        {tab === 'ppt' && <WorkshopView key="ppt" kind="ppt" />}
        {tab === 'novel' && <NovelStudioView />}
        {tab === 'story' && <StoryPanel />}
        {tab === 'ui' && <WorkshopUiBoard />}
        {tab === 'quality' && <QualityPanel />}
      </div>
    </div>
  )
}
