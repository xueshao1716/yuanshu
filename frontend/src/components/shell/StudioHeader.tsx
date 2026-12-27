import { useState, type ReactNode } from 'react'
import { Bell, BrainCircuit, Palette, PanelLeftOpen, Search, UserRound } from 'lucide-react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import BrandMark from '../BrandMark'
import { useCompanionContext } from '../xiaoyu/CompanionProvider'
import { MoodPanel } from '../panels/MoodPanel'
import { ROUTE_LABELS, STUDIO_PRIMARY, railOwner } from '../../nav'
import type { Route } from '../../hooks/useHashRoute'
import '../../theme/studio.css'

export default function StudioHeader({ route, nav, pending, more, accounts, sessions, search, pins, dynamics }: {
  dynamics?: ReactNode
  pins: Route[]; route: Route; nav: (r:Route)=>void; pending: number; more?: ReactNode
  accounts: ()=>void; sessions?: ()=>void; search: ()=>void
}) {
  const primary = [...STUDIO_PRIMARY, ...pins]
  const active = pins.includes(route) ? route : railOwner(route)
  const companion = useCompanionContext()
  const [open, setOpen] = useState(false)
  const { emotion } = companion
  const { tide, meta } = emotion
  return <>
    <header className="ys-mast" data-cover={route==='home' || undefined}>
      <div>
        <button className="ys-wordmark" onClick={()=>nav('home')} aria-label="元枢首页">
          <BrandMark size={36} color="currentColor" satellite="var(--ys-gold)"/>元枢
        </button>
        {sessions && <button onClick={sessions} aria-label="展开会话栏"><PanelLeftOpen size={18}/></button>}
      </div>
      <nav aria-label="主导航">
        {primary.map(key=><button key={key} aria-current={active===key?'page':undefined}
          onClick={()=>nav(key)}>{key==='models' ? '模型管理' : ROUTE_LABELS[key]}</button>)}
        {more}
      </nav>
      <div>
        <button className="ys-search" onClick={search} aria-label="搜索命令" title="搜索命令 Ctrl+K"><Search size={18}/></button>
        {route!=='chat' && <button className="ys-mood" aria-label="情绪潮汐" onClick={()=>setOpen(true)}
          aria-description={meta.header || meta.panel} title={meta.header || meta.panel} aria-expanded={open}
          data-tide={tide.tone} style={tide.style}>
          <span aria-hidden="true">{tide.bars.map((h,i)=><i key={i} style={{height:h}}/>)}</span>
          {meta.header}
        </button>}
        <button title="目标与跟进" aria-label="查看待决定事项" onClick={()=>nav('goals')}><Bell size={19}/>{pending>0 && <i className="ys-dot"/>}</button>
        {dynamics}
        <Menu.Root>
          <Menu.Trigger aria-label="个人与设置" title="个人与设置"><UserRound size={18}/></Menu.Trigger>
          <Menu.Portal>
            <Menu.Content className="ys-account" collisionPadding={10} align="end" sideOffset={8}>
              <Menu.Item onSelect={accounts}><UserRound/>登录管理</Menu.Item>
              <Menu.Item onSelect={()=>nav('models')}><BrainCircuit/>模型管理</Menu.Item>
              <Menu.Item onSelect={()=>nav('themes')}><Palette/>外观与主题</Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </div>
    </header>
    {open && <MoodPanel open onClose={()=>setOpen(false)} emotion={emotion} action={companion.action} known={!!companion.facts?.known} skin={companion.skin}/>}
  </>
}
