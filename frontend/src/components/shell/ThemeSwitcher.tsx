import { Palette } from 'lucide-react'

export default function ThemeSwitcher({ onOpenTheme, active }: { onOpenTheme: () => void; active: boolean }) {
  return (
    <button type="button" aria-label="切换主题" title="编辑主题 →"
      className="desktop-rail-item rounded-pi-md flex items-center gap-2 text-pi-dim hover:bg-pi-bg3"
      aria-current={active ? 'page' : undefined} onClick={onOpenTheme}>
      <Palette size={18} aria-hidden="true" />
      <span className="desktop-rail-label">主题外观</span>
    </button>
  )
}
