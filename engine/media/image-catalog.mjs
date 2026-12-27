import { createHash } from 'node:crypto'
import { discoverCustomModels } from '../model/probe.mjs'

// Share only overlapping reads. A new request after completion must see catalog changes.
const pending = new Map()
export async function checkImageCatalog({provider,modelId,model,baseUrl,key}) {
  if (model?.discoverySource !== 'catalog') return
  const api = model.api || 'openai-completions'
  const scope = createHash('sha256').update(JSON.stringify([provider,baseUrl,api,key])).digest('hex')
  if (!pending.has(scope)) {
    pending.set(scope, discoverCustomModels(baseUrl,key,new Map(),{api})
      .finally(()=>pending.delete(scope)))
  }
  let models
  try {
    models = await pending.get(scope)
  } catch (err) {
    throw Object.assign(new Error('无法核对绘图模型目录，未发送绘图请求，请检查连接或授权'), {
      code:'IMAGE_CATALOG_UNAVAILABLE', catalogStatus:err?.status
    })
  }
  if (!models.some(m=>m.id===modelId)) {
    throw Object.assign(new Error('绘图模型不可用：当前账号目录没有该型号，未发送绘图请求，请重新选择模型'), {
      code:'IMAGE_MODEL_MISSING'
    })
  }
}
