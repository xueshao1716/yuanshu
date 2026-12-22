import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import type { Route } from '../../hooks/useHashRoute'
import { groupRoutes, railOwner } from '../../nav'
import { PatchBadge } from '../../soul/usePatches'

export default function DesktopMoreMenu({
  items,
  route,
  nav,
  studio,
}: {
  studio?: boolean
  items: { route: Route; icon: typeof Ellipsis; label: string }[]
  route: Route
  nav: (r: Route) => void
}) {
  const [open, setOpen] = useState(false)
  const owner = railOwner(route)
  const current = items.find(item => item.route === owner)
  const moreActive = !!current

  return (
    <Menu.Root open={open} onOpenChange={setOpen}>
      <Menu.Trigger asChild>
      <button
        aria-label={moreActive ? `更多：${current?.label || '更多'}` : '更多'}
        aria-expanded={open}
        aria-current={moreActive ? 'page' : undefined}
        title="更多"
        className={studio ? 'ys-more' : `desktop-rail-item rounded-pi-md flex items-center gap-2 relative transition-[background-color,color,border-color,box-shadow,transform] duration-200 ${
          moreActive || open ? 'bg-pi-accent text-pi-on-accent shadow-md shadow-pi-accent/25' : 'text-pi-dim2 hover:text-pi-text hover:bg-pi-bg3'}`}
      >
        {studio ? '更多' : <><Ellipsis className="w-[18px] h-[18px]" strokeWidth={1.8} />
        <span className="desktop-rail-label">{current?.label || '更多'}</span></>}
      </button>
      </Menu.Trigger>
      <Menu.Portal>
          <Menu.Content side={studio ? 'bottom' : 'right'} align={studio ? 'center' : 'start'} sideOffset={8} collisionPadding={8} className="z-50 panel !p-3 space-y-2 w-80 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto">
            {groupRoutes(items).map(group => (
              <Menu.Group key={group.label}>
                <Menu.Label className="block px-3 py-1 text-xs font-medium text-pi-dim">{group.label}</Menu.Label>
                <div className="grid grid-cols-2 gap-x-1">
                  {group.items.map(n => (
                    <Menu.Item
                      key={n.route}
                      aria-current={owner === n.route ? 'page' : undefined}
                      className={`flex items-center gap-2 px-3 min-h-11 rounded-pi-sm text-sm cursor-pointer data-[highlighted]:bg-pi-bg3 ${
                        owner === n.route ? 'bg-pi-accent/10 text-pi-text' : 'text-pi-dim hover:bg-pi-bg3 hover:text-pi-text'}`}
                      onSelect={() => nav(n.route)}
                    >
                      <n.icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.8} />
                      {n.label}
                      {n.route === 'soul' && <PatchBadge />}
                    </Menu.Item>
                  ))}
                </div>
              </Menu.Group>
            ))}
          </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
