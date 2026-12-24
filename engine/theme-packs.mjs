import fs from 'node:fs'
import { atomicWriteJson } from './atomic-io.mjs'
import { validatePack } from '../shared/theme-schema.mjs'

export function themeLibrary(file) {
  return function library({action='list', pack, name}={}) {
    if (action==='preview') return {pack:validatePack(pack)}
    const packs = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')).map(validatePack) : []
    if (action==='list') return {packs}
    if (action==='save') {
      validatePack(pack)
      if (packs.some(p=>p.name===pack.name)) throw new TypeError('已有同名主题，请改名后保存')
      packs.unshift(pack)
      if (packs.length>32 || JSON.stringify(packs).length>8000000) throw new TypeError('主题库已满，请导出并移除不用的主题')
    } else if (action==='delete') {
      const index = packs.findIndex(p=>p.name===name)
      if (index<0) throw new TypeError('未找到这个主题')
      packs.splice(index,1)
    } else throw new TypeError('未知主题操作')
    atomicWriteJson(file,packs)
    return {packs}
  }
}

export async function designPack(brief, generate) {
  if (typeof brief !== 'string' || !brief.trim() || brief.length>500) throw new TypeError('请用 500 字以内描述主题')
  const template = {version:1,name:'远山',light:{bg:'#f7f9fb',text:'#152438',accent:'#235975'},
    dark:{bg:'#101a28',text:'#f7f9fb',accent:'#a7d8ed'},tone:'dark',motion:'system',material:'paper',step:.045}
  const prompt = '根据描述设计元枢主题。只输出一个 JSON，严格遵循示例结构，不附加字段：' +
    JSON.stringify(template) + '。name 为 1-32 个汉字或字母数字。tone 可选 light/dark；motion 可选 off/system；material 可选 paper/glass；step 在 0.02 至 0.08。使用六位十六进制色，浅底接近白色、深底接近黑色，正文和主色对背景对比度均至少 4.5:1。描述：' + brief
  const answer = await generate(prompt)
  let result
  try { result = JSON.parse(answer.trim().replace(/^\x60{3}(?:json)?/i,'').replace(/\x60{3}$/,'')) }
  catch { throw new TypeError('模型没有返回主题，请重试或手动设计') }
  if (result?.desktop || result?.mobile) throw new TypeError('请单独生成背景图')
  return {pack:validatePack(result)}
}
