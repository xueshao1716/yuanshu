import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = file=>readFileSync('frontend/src/'+file,'utf8')
const helpers = ()=>import('../../frontend/src/components/chat/welcome.mjs')

test('时段交界、跨午夜、雨雪优先于温度，夜间不催办',async()=>{
  const {greeting,clock,dateLabel}=await helpers()
  for (const [hour,word] of [[0,'夜深'],[4,'夜深'],[5,'早安'],[9,'上午'],[11,'中午'],[14,'下午'],[18,'晚上'],[23,'夜深']])
    assert.ok(greeting(hour,null).includes(word))
  assert.ok(greeting(8,{icon:'snow',temp:-8}).includes('雪'))
  assert.ok(greeting(8,{icon:'rain',temp:0}).includes('雨'))
  assert.ok(greeting(14,{icon:'sun',temp:35}).includes('水'))
  const midnight = new Date(2026,11,31,24)
  assert.equal(clock(midnight),'00:00')
  assert.equal(dateLabel(midnight),'1月1日 周五')
})

test('只有有效且未过期的天气用于问候，允许零度和负温',async()=>{
  const {freshWeather}=await helpers()
  const now={at:new Date(0).toISOString(),temp:0,text:'晴'}
  assert.equal(freshWeather(now,1800000),true)
  assert.equal(freshWeather({...now,temp:-4},250),true)
  assert.equal(freshWeather(now,1800001),false)
  assert.equal(freshWeather(now,-1),false)
  for (const props of [{temp:null},{text:'—'},{at:'bad'},{error:'timeout'}])
    assert.equal(freshWeather({...now,...props},0),false)
})

test('开场只接场景和草稿通道，查询回忆由用户点击触发',()=>{
  const chat = read('components/chat/ChatArea.tsx')
  assert.ok(chat.includes('<ChatWelcome insert={text=>insertSupplement.current?.(text)}'))
  const welcome = read('components/chat/ChatWelcome.tsx')
  for(const text of ['帮我安排今天的事情','陪我随便聊聊','把我的灵感变成作品','帮我理清一个问题','visibilitychange','#/soul?s=herview','insert(text)'])
    assert.ok(welcome.includes(text),text)
  assert.ok(welcome.includes('先跟你聊聊。请先听我描述，不要直接执行；理解后再问我想做成什么作品'))
  assert.ok(!welcome.includes('onSend'))
  assert.ok(read('soul/HerView.tsx').includes('<WeatherCity'))
  assert.ok(read('soul/WeatherCity.tsx').includes('onClick={suggest}'))
  assert.ok(read('components/chat/SendBox.tsx').includes('streaming || value.trim() || files.length'))
})
