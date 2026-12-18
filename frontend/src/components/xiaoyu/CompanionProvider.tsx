import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { readPreference, savePreference } from './useWidgetMotion'
import { PortraitContext, useGallery, useNativePortrait } from './useGallery'
import { useCompanion } from './useCompanion'
import XiaoyuWidget from '../XiaoyuWidget'

type Companion = ReturnType<typeof useCompanion> & ReturnType<typeof useGallery> & { enabled:boolean; setEnabled:(enabled:boolean)=>void; desktopBubble: ReturnType<typeof useNativePortrait> }
const CompanionContext = createContext<Companion | null>(null)

export function CompanionProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(() => readPreference('yuanshu_companion_enabled') !== 'false'
    && readPreference('yuanshu_companion_hidden') !== 'true')
  const gallery = useGallery()
  const companion = useCompanion(enabled)
  const desktopBubble = useNativePortrait(gallery.skin, gallery.images, companion.action)
  const setEnabledPersisted = useCallback((next: boolean) => {
    setEnabled(next)
    savePreference('yuanshu_companion_enabled', String(next))
    savePreference('yuanshu_companion_hidden', 'false')
  }, [])
  const value = { ...companion, ...gallery, enabled, desktopBubble, setEnabled: setEnabledPersisted }
  return <CompanionContext.Provider value={value}>
    <PortraitContext.Provider value={gallery.images ?? {}}>
      {children}
      {enabled && <XiaoyuWidget companion={companion} hide={() => setEnabledPersisted(false)} skin={gallery.skin} />}
    </PortraitContext.Provider>
  </CompanionContext.Provider>
}

export function useCompanionContext() {
  const value = useContext(CompanionContext)
  if (!value) throw new Error('useCompanionContext must be used inside CompanionProvider')
  return value
}
