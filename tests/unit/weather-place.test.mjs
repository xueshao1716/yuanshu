import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { readWeather } from '../../engine/weather.mjs'
import { snippetsFromEntries } from '../../engine/recall-api.mjs'

const locationModule = () => import('../../engine/weather-place.mjs')
const city = {name:'兰州',latitude:36.06,longitude:103.83}
function workspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'city-test-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  return root
}

test('未设城市的新对话不联网取默认天气，经典模式仍保留默认', async t=>{
  const root = workspace(t)
  let calls=0
  const fetchImpl = async ()=>{ calls++; return {ok:true,json:async()=>({current:{temperature_2m:0,weather_code:0}})} }
  assert.deepEqual(await readWeather(root,{configuredOnly:true,fetchImpl}),{configured:false})
  assert.equal(calls,0)
  assert.equal((await readWeather(root,{fetchImpl})).place,'兰州')
})

test('回忆保留短的居住声明，候选仅来自本人明确陈述',async ()=>{
  const snippets=snippetsFromEntries(['我住在兰州','好啊'].map(content=>({type:'message',message:{role:'user',content}})))
  assert.equal(snippets.length,1)
  const {citySuggestions}=await locationModule()
  const other = ['我不住在北京','我住在上海出差','我住在成都酒店','假如我住在香港','他说我住在武汉','「我住在深圳」','我住在西安的项目附近','我打算搬去苏州','我住在南京吗？','我住在济南市历下区','我住在昆明旅游','我常住广州是假的']
  other.push('我住在广州开会','我住在广州三天','我住在上海公寓','我家在北京出差中','我住在南京还是上海')
  const hits = citySuggestions([...snippets,...other.map(text=>({text,role:'user'})),{role:'assistant',text:'我住在南宁'},{role:'user',text:'我搬到杭州定居了。',ts:1000}])
  assert.deepEqual(hits,[{name:'杭州',ts:1000},{name:'兰州',ts:null}])
})

test('兼容旧配置，校验坐标且只存城市字段，换城及清除阻止旧天气回填',async t=>{
  const root=workspace(t)
  const {readPlace,savePlace}=await locationModule()
  const file=path.join(root,'记忆/运行时/位置.json')
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,JSON.stringify(city))
  assert.equal(readPlace(root).name,'兰州')
  assert.throws(()=>savePlace(root,{...city,latitude:91}))
  assert.throws(()=>savePlace(root,{...city,name:''}))
  assert.equal(readPlace(root).latitude,36.06)
  const pending=readWeather(root,{configuredOnly:true,fetchImpl:async()=>({ok:true,json:async()=>({current:{temperature_2m:-2,weather_code:71}})})})
  savePlace(root,{name:'杭州',latitude:30.27,longitude:120.15,source:'chat',quote:'不落盘'})
  assert.equal(readPlace(root).source,'chat')
  assert.ok(!fs.readFileSync(file,'utf8').includes('不落盘'))
  assert.equal((await pending).configured,false)
  assert.ok(!fs.existsSync(path.join(root,'记忆/运行时/天气缓存.json')))
  savePlace(root,null)
  assert.equal(readPlace(root),null)
})

test('城市查询只发城市名和固定参数，过滤无效结果及异常响应',async ()=>{
  const {searchCities}=await locationModule()
  const results=await searchCities('兰州市',async url=>{
    const u=new URL(url)
    assert.equal(u.hostname,'geocoding-api.open-meteo.com')
    assert.equal(u.searchParams.get('name'),'兰州')
    return {ok:true,json:async()=>({results:[{...city,country:'中国',admin1:'甘肃省'},{...city,longitude:200}]})}
  })
  assert.deepEqual(results,[{...city,region:'甘肃省 · 中国'}])
  await assert.rejects(searchCities('地址/123',()=>assert.fail('不应发送')))
  await assert.rejects(searchCities('兰州',async()=>({ok:false})))
})
