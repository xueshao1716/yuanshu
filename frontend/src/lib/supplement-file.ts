import { hash } from 'fast-sha256'
import { apiUrl, getToken } from '../api'
import type { Attachment } from './supplement-outbox'

const limit = 12 * 1024 * 1024
export async function snapshotFile(path:string, local?:File):Promise<Attachment> {
  if ((local?.size || 0) > limit) throw Error('文件超过 12 MiB，请缩小后再补充。')
  const binary = /\.(pdf|docx|xlsx|pptx)$/i.test(path)
  if (binary && local) throw Error('请先将文档放入工作区，再用 @ 引用。')
  let source: File | Response
  if (local) source = local
  else {
    const response = await fetch(apiUrl('/api/ws/file?path='+encodeURIComponent(path)), {
      headers:{Authorization:'Bearer '+getToken()},cache:'no-store',
    })
    if (!response.ok || Number(response.headers.get('content-length')) > limit) throw Error('工作区文件不可用或超过 12 MiB。')
    source = response
  }
  const bytes = new Uint8Array(await source.arrayBuffer())
  if (bytes.length > limit) throw Error('文件超过 12 MiB。')
  if (binary) return {path, content:'',digest:Array.from(hash(bytes),n=>n.toString(16).padStart(2,'0')).join('')}
  const image = path.match(/\.(png|jpe?g|webp|gif)$/i)
  if (image && bytes.length) {
    let data = ''
    for (let i=0;i<bytes.length;i+=32768) data+=String.fromCharCode(...bytes.subarray(i,i+32768))
    return {path, content:'', image:'data:image/'+image[1].toLowerCase().replace('jpg','jpeg')+';base64,'+btoa(data)}
  }
  if (!image && !bytes.includes(0)) {
    try { return {path,content:new TextDecoder('utf-8',{fatal:true}).decode(bytes)} } catch { /* unsupported */ }
  }
  throw Error('请选择 UTF-8 文本、PNG、JPEG、WebP 或 GIF。')
}
