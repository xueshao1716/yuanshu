import { Route, Zap } from 'lucide-react'
import type { Model } from '../../types'

export type ActiveModelHeroProps = {
  currentModel: string
  model?: Model
}

export default function ActiveModelHero({ currentModel, model }: ActiveModelHeroProps) {
  const isAuto = currentModel === 'auto/auto'
  const free = model?.free || (model?.note || '').includes('免费')

  return (
    <section className="panel !p-4 sm:!p-5 mb-4" aria-labelledby="active-model-title">
      <div className="flex items-center gap-3">
        {isAuto ? <Zap className="w-5 h-5 text-pi-accent" /> : <Route className="w-5 h-5 text-pi-accent" />}
        <div className="min-w-0">
          <span className="text-xs text-pi-dim">当前会话模型</span>
          <h2 id="active-model-title" className="text-[17px] font-semibold text-pi-text truncate" title={currentModel}>
            {isAuto ? '自动选择' : model?.name || currentModel}
            {free && <span className="ml-2 text-xs text-pi-success">免费</span>}
          </h2>
        </div>
      </div>
      <details className="mt-1 text-xs text-pi-dim">
        <summary className="cursor-pointer py-2">如何选择模型？</summary>
        <p className="leading-5">自动模式按任务挑选通道，手动选择只改变当前会话。新会话和后台任务的模型在「默认设置」里修改。</p>
        {!isAuto && <p className="mt-1 font-mono break-all">{currentModel}</p>}
      </details>
    </section>
  )
}
