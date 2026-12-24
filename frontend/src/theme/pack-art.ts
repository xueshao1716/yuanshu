import { getApiBase, getToken, MediaApi } from '../api'
import { fileAccess } from '../lib/file-access'
import { artSize, extractPalette } from './presets.mjs'
import type { Model } from '../types'

export async function paintArt(model:Model, brief:string, vertical:boolean) {
  const prompt = brief + '。用作工作台整幅背景，无字、无水印，低噪点。' +
    (vertical ? '竖构图，主体位于上三分之一，下半部简洁。' : '横构图，主体靠右，左半部大面积留白。')
  const result = await MediaApi.image({provider:model.provider, modelId:model.id, prompt, size:artSize(model.provider,vertical)})
  if (!result.image || new URL(result.image, 'https://workspace.invalid').pathname !== '/api/ws/file') {
    throw new Error('未收到工作台本地图片，请从资产库手动导入')
  }
  const access = fileAccess(result.image,getApiBase(),getToken(),true)
  const res = await fetch(access.url,{headers:access.headers,redirect:'error'})
  if (!res.ok) throw new Error('无法读取生成的图片')
  return res.blob()
}

// Chromium may wrap a canvas VP8 image with an sRGB ICC profile. Keep only
// the image chunk so exported packages never carry opaque metadata.
function stripCanvasProfile(art:string) {
  const [header,encoded]=art.split(',')
  const bytes=atob(encoded)
  if (bytes.slice(12,16)!=='VP8X' || bytes.slice(30,34)!=='ICCP') return art
  const size=new DataView(Uint8Array.from(bytes.slice(34,38),c=>c.charCodeAt(0)).buffer).getUint32(0,true)
  const chunk=bytes.slice(38+size+(size%2))
  if (!chunk.startsWith('VP8 ')) return art
  const n=chunk.length+4
  const length=String.fromCharCode(n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255)
  return header+','+btoa('RIFF'+length+'WEBP'+chunk)
}

export async function prepareArt(blob:Blob) {
  if (!/^image\/(png|jpeg|webp)$/.test(blob.type) || blob.size > 16*1024*1024)
    throw new Error('请选择 16 MB 以内的 JPG、PNG 或 WebP')
  const image = await createImageBitmap(blob)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1,1920/Math.max(image.width,image.height))
    canvas.width = Math.max(1,Math.round(image.width*scale))
    canvas.height = Math.max(1,Math.round(image.height*scale))
    const ctx = canvas.getContext('2d',{alpha:false})
    if (!ctx) throw new Error('此设备不能处理图片')
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    let art = ''
    for (const quality of [.87,.72,.55,.38]) {
      art = canvas.toDataURL('image/webp',quality)
      if (art.length<=800000) break
    }
    if (!art.startsWith('data:image/webp;') || art.length>800000) throw new Error('无法压缩为主题背景，请换一张较小的图片')
    // The small sample limits readback cost and avoids choosing a single background pixel.
    canvas.width=canvas.height=16
    ctx.drawImage(image,0,0,16,16)
    const pixels = ctx.getImageData(0,0,16,16).data
    const rgb = [0,0,0]
    for (let i=0; i<pixels.length; i+=4) for (let j=0;j<3;j++) rgb[j]+=pixels[i+j]/256
    return {art:stripCanvasProfile(art),colors:extractPalette(rgb)}
  } finally { image.close() }
}
