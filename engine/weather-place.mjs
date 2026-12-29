import fs from 'node:fs'
import path from 'node:path'
import { atomicWriteJson } from './atomic-io.mjs'

const file = root => path.join(root, '记忆/运行时/位置.json')
const validCoords = p => Number.isFinite(p?.latitude) && Math.abs(p.latitude) <= 90 &&
  Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180
const validName = s => typeof s === 'string' && /^[\p{L}\p{M}][\p{L}\p{M} ·.'’()-]{0,49}$/u.test(s)

export function readPlace(root) {
  try {
    const p = JSON.parse(fs.readFileSync(file(root), 'utf8'))
    if (validCoords(p)) return {
      name: String(p.name || '当前地点'), latitude: p.latitude, longitude: p.longitude,
      source: ['manual','chat'].includes(p.source) ? p.source : 'existing'
    }
  } catch {}
  return null
}

export function savePlace(root, choice) {
  if (choice === null) {
    fs.rmSync(file(root), {force:true})
  } else {
    if (!validCoords(choice) || !validName(choice.name)) throw new Error('请选择有效的天气城市')
    const {name, latitude, longitude} = choice
    atomicWriteJson(file(root), {name, latitude, longitude, source:choice.source === 'chat' ? 'chat' : 'manual'})
  }
  // 旧响应还会按城市核对，不让缓存清理失败影响已完成的保存。
  try { fs.rmSync(path.join(root, '记忆/运行时/天气缓存.json'), {force:true}) } catch {}
  return readPlace(root)
}

// 只接受独立的第一人称居住声明。宁可漏选，也不把一段聊天当查询参数。
export function residence(text) {
  if (typeof text !== 'string' || text.length > 30) return null
  const m = text.trim().match(/^我(?:现在|目前|一直|长期)?(?:住在|常住在?|定居在?|家在)(\p{Script=Han}{2,8})[。！!.]?$/u)
    || text.trim().match(/^我(?:已经)?搬到(\p{Script=Han}{2,8})定居了?[。！!.]?$/u)
  const name = m?.[1]
  if (!name || /出差|开会|酒店|项目|宾馆|上班|旅游|旅行|暂住|附近|民宿|机场|以前|朋友|同事|公司|假|不是|大学|学校|公寓|小区|还是|或者|[的了吗呢吧路街巷镇村区号楼栋]|[天晚周月年]$/.test(name)) return null
  return cityName(name)
}

// Open-Meteo 常用短名索引中文城市；“杭州市”可能无结果，“上海市”甚至只命中海外同名地点。
const cityName = name => name.replace(/^(\p{Script=Han}{2,})市$/u,'$1')

export function citySuggestions(snippets) {
  const found = new Map()
  for (const row of snippets) {
    if (row?.role !== 'user') continue
    const name = residence(row.text)
    if (!name) continue
    const ts = row.ts && new Date(row.ts).getTime() || null
    if (!found.has(name) || ts > found.get(name).ts) found.set(name, {name,ts})
  }
  return [...found.values()].sort((a,b)=>b.ts-a.ts).slice(0,5)
}

export async function searchCities(query, fetchImpl = globalThis.fetch) {
  const name = typeof query === 'string' ? cityName(query.trim()) : ''
  if (!validName(name) || name.length < 2) throw new Error('请输入城市名')
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({name,language:'zh',count:'8'}).toString()
  const response = await fetchImpl(url, {signal:AbortSignal.timeout(7000)})
  if (!response.ok) throw new Error('城市查询暂不可用')
  const {results=[]} = await response.json()
  return results.filter(p=>validCoords(p) && validName(p.name) && (!p.feature_code || p.feature_code.startsWith('PPL')))
    .map(({name,latitude,longitude,admin2,admin1,country})=>({
      name,latitude,longitude,region:[...new Set([admin2,admin1,country].filter(Boolean))].join(' · ')
    }))
}
