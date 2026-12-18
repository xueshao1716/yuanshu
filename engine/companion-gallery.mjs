import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { atomicWriteJson } from './atomic-io.mjs'
import { GALLERIES, OFFICIAL, POSES } from './portrait-presets.mjs'

function check(ok, message = '形象组无效') {
  if (!ok) throw new RangeError(message)
}
function validImage(src) {
  if (typeof src !== 'string' || src.length > 500000 || !/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src)) return false
  const bytes = Buffer.from(src.split(',')[1], 'base64')
  if (bytes.length < 24) return false
  if (src.startsWith('data:image/png')) return bytes.toString('hex',0,8) === '89504e470d0a1a0a' &&
    bytes.readUInt32BE(16) <= 1024 && bytes.readUInt32BE(20) <= 1024
  return bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP'
}

export function createGallery(root) {
  const dir = path.join(root, '.yuanshu', 'portraits')
  const index = path.join(dir, 'index.json')
  const presets = GALLERIES.map(({id,label}) => ({id,label,official:OFFICIAL.includes(id)}))
  const list = () => fs.existsSync(index) ? JSON.parse(fs.readFileSync(index,'utf8')) :
    { revision:0, skin:null, groups:presets }
  const file = key => {
    check(typeof key === 'string' && /^[a-f0-9-]{36}$/.test(key))
    return path.join(dir, key + '.json')
  }
  function images(id) {
    const group = list().groups.find(g => g.id === id)
    check(group)
    return group.key ? JSON.parse(fs.readFileSync(file(group.key),'utf8')) : {}
  }
  function change(body) {
    const state = list()
    check(body?.revision === state.revision, '图库已更新，请刷新后重试')
    const {op, id} = body
    const group = state.groups.find(g => g.id === id)
    const preset = presets.find(g => g.id === id)
    const previous = group?.key
    if (op === 'select') {
      check(group)
      state.skin = id
    } else if (op === 'restore') {
      check(preset && !group)
      state.groups.push(preset)
    } else {
      check(!group?.official, '官方形象不可修改')
      if (op === 'delete') {
        check(group)
        state.groups = state.groups.filter(g => g !== group)
        if (!state.skin || state.skin === id) state.skin = OFFICIAL[0]
      } else {
        check(op === 'save' && (id === undefined || group))
        const {label, images} = body
        check(typeof label === 'string' && label.trim().length && label.length <= 24, '请填写 1 到 24 个字的名称')
        check(images && typeof images === 'object' && !Array.isArray(images))
        for (const [pose,src] of Object.entries(images)) check(POSES.includes(pose) && validImage(src), '请换一张有效的小图')
        check(preset || images.neutral, '请先添加主图')
        check(group || state.groups.filter(g=>g.id.startsWith('custom-')).length < 32, '最多添加 32 个自定义组')
        const item = group || {id:'custom-' + randomUUID(), official:false}
        if (!group) state.groups.push(item)
        item.label = label.trim()
        item.key = Object.keys(images).length ? randomUUID() : null
        if (item.key) atomicWriteJson(file(item.key),images)
        if (!group) state.skin = item.id
      }
    }
    state.revision++
    atomicWriteJson(index,state)
    if (previous && ['save','delete'].includes(op)) {
      try { fs.unlinkSync(file(previous)) } catch { /* index already committed */ }
    }
    return state
  }
  return { list, images, change }
}
