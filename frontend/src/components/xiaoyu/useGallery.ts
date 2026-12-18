import { createContext, useEffect, useState } from 'react'
import useSWR from 'swr'
import { api, getApiBase } from '../../api'
import { useApp } from '../../store'
import { readPreference, savePreference } from './useWidgetMotion'
import { GALLERIES, OFFICIAL, normalizeSkin, galleryImage } from './widget-state.mjs'
import { portraitAssetUrl } from './portrait-asset.mjs'

export type Images = Record<string,string>
export type Group = { id:string; label:string; official:boolean; key?:string }
type Catalog = { groups:Group[]; skin:string|null; revision:number }
const endpoint = '/api/companion/gallery'
const presets = GALLERIES.map(g => ({ ...g, official:OFFICIAL.includes(g.id) }))
export const PortraitContext = createContext<Images>({})

export function useImages(group?: Group) {
  const {authed,token} = useApp()
  const id = group?.id
  return useSWR(authed && group?.key ? ['portrait-images',getApiBase(),token,id,group.key] : null,
    () => api<Images>(endpoint + '?id=' + encodeURIComponent(id!)), {revalidateOnFocus:false})
}

export function useGallery() {
  const {authed,token} = useApp()
  const base = getApiBase()
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const catalog = useSWR(authed ? ['portrait-catalog',base,token] : null, async () => {
    const result = await api<Catalog>(endpoint)
    if (!Array.isArray(result.groups)) throw new Error('图库未连接')
    return result
  }, {refreshInterval:15000, revalidateOnFocus:true})
  const groups:Group[] = catalog.data?.groups ?? presets
  const local = normalizeSkin(readPreference('xiaoyu_skin') ?? 'portrait-tide')
  const current = groups.find(g => g.id === (catalog.data?.skin || local)) ?? groups[0]
  const images = useImages(current)
  const skin = current.id
  useEffect(() => {
    if (catalog.data && !skin.startsWith('custom-')) savePreference('xiaoyu_skin',skin)
  }, [catalog.data,skin])
  const change = async (patch:object) => {
    if (!catalog.data || busy) return false
    setMessage('')
    setBusy(true)
    try {
      await catalog.mutate(api<Catalog>(endpoint,{method:'POST', body:{revision:catalog.data.revision,...patch}}), false)
      return true
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '保存失败，请重试')
      void catalog.mutate()
      return false
    } finally { setBusy(false) }
  }
  return { groups, skin, images:images.data, ready:!!catalog.data, busy, change,
    revision:catalog.data?.revision, chooseSkin:(id:string)=>change({op:'select',id}),
    message:message || (catalog.error ? '图库未连接，请检查元枢服务版本。' : images.error ? '形象加载失败，请重试。' : '') }
}

type Native = { setPortrait?:(src:string)=>void }
type Desktop = { __TAURI__?: {core?: { invoke:(command:string,args:object)=>Promise<unknown> }} }
export function useNativePortrait(skin:string, images:Images|undefined, action:string) {
  const phone = (globalThis as {YuanshuPhone?:Native}).YuanshuPhone
  const invoke = (globalThis as Desktop).__TAURI__?.core?.invoke
  const [available,setAvailable] = useState(false)
  const [enabled,setEnabled] = useState(()=>readPreference('yuanshu_desktop_bubble') !== 'false')
  useEffect(()=>{
    if (!invoke) return
    let current = true
    invoke('configure_bubble',{enabled}).then(()=>{
      if (current) setAvailable(true)
    }).catch(()=>{ if (current) setAvailable(false) })
    return ()=>{ current = false }
  },[invoke,enabled])
  useEffect(()=>()=>{
    if (invoke) void invoke('configure_bubble',{enabled:false,portrait:''}).catch(()=>{})
  },[invoke])
  const src = portraitAssetUrl(galleryImage(skin,images,action))
  useEffect(()=>{
    if (!phone?.setPortrait && !(available && enabled)) return
    const send = (portrait:string) => {
      phone?.setPortrait?.(portrait)
      if (available && enabled) void invoke?.('configure_bubble',{enabled,portrait}).catch(()=>{})
    }
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 144
      const side = Math.min(img.width,img.height)
      const ctx = canvas.getContext('2d')
      if (!ctx || !side) return
      ctx.drawImage(img,(img.width-side)/2,(img.height-side)*.12,side,side,0,0,144,144)
      send(canvas.toDataURL('image/png'))
    }
    img.onerror = () => send('')
    img.src = src
    return () => { img.onload = img.onerror = null }
  },[phone,src,available,enabled,invoke])
  return available ? {enabled, toggle:(on:boolean)=>{
    savePreference('yuanshu_desktop_bubble',String(on))
    setEnabled(on)
  }} : null
}
