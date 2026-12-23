import { useEffect, useState } from 'react'
import type { Route } from './useHashRoute'
import { RAIL_MORE, railOwner } from '../nav'
import { shortcuts } from '../lib/scene-workspace.mjs'

const available: Route[] = [...RAIL_MORE, 'canvas', 'models', 'themes', 'engine', 'gateway']
const key = 'ys.nav.pins'
function readPins() {
  try { return shortcuts(JSON.parse(localStorage.getItem(key) || '[]'), available) }
  catch { return [] }
}

export function useStudioNav(route: Route) {
  const [pins, setPins] = useState(readPins)
  const [recent, setRecent] = useState<Route[]>([])
  const [wide, setWide] = useState(() => window.innerWidth >= 1100)
  useEffect(() => {
    const size = () => setWide(window.innerWidth >= 1100)
    const sync = () => setPins(readPins())
    window.addEventListener('resize', size)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('resize', size)
      window.removeEventListener('storage', sync)
    }
  }, [])
  useEffect(() => {
    setRecent(prev => shortcuts([route, railOwner(route), ...prev], available, 5))
  }, [route])
  function toggle(item: Route) {
    const next = pins.includes(item) ? pins.filter(r => r !== item) : shortcuts([item, ...pins], available)
    setPins(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch {}
  }
  return { pins, visible: wide ? pins : [], recent, toggle }
}
export type StudioNav = ReturnType<typeof useStudioNav>
