import { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { WeatherApi, type CityOption, type CitySuggestion, type WeatherPlace } from '../api'
import { Block, errorText } from './shared'

const sources = { manual:'手动设置', chat:'从聊天确认', existing:'已有配置' }

export default function WeatherCity() {
  const { data, error, mutate } = useSWR('weather-place', WeatherApi.place)
  const { mutate: invalidate } = useSWRConfig()
  const place = data?.place
  const [name,setName] = useState('')
  const [source,setSource] = useState<'chat'|'manual'>('manual')
  const [suggestions,setSuggestions] = useState<CitySuggestion[]>([])
  const [cities,setCities] = useState<CityOption[]>([])
  const [busy,setBusy] = useState(false)
  const [note,setNote] = useState('')
  const [problem,setProblem] = useState('')

  async function run(work:()=>Promise<void>) {
    if (busy) return
    setBusy(true)
    setNote('')
    setProblem('')
    try { await work() }
    catch (e) { setProblem(errorText(e)) }
    finally { setBusy(false) }
  }
  function choose(value:string,from:'chat'|'manual') {
    setName(value)
    setSource(from)
    setCities([])
    setNote('')
    setProblem('')
  }
  const suggest = ()=>run(async()=>{
    setCities([])
    setSuggestions([])
    const result = await WeatherApi.suggestions()
    setSuggestions(result.cities)
    setNote(result.cities.length ? '选择你常住的城市，再点查询核对。' : '没有找到明确的常住城市，请手动输入。')
  })
  const search = ()=>run(async()=>{
    setCities([])
    setSuggestions([])
    const result = await WeatherApi.search(name.trim())
    setCities(result.cities)
    setNote(result.cities.length ? '请核对城市和地区，保存后生效。' : '没找到这座城市，请核对城市名或试试拼音。')
  })
  const save = (next:WeatherPlace|null)=>run(async()=>{
    const result = await WeatherApi.save(next)
    await mutate(result,{revalidate:false})
    await invalidate(key=>key==='weather-now' || (Array.isArray(key) && key[0]==='welcome-weather'), undefined, {revalidate:true})
    choose('','manual')
    setSuggestions([])
    setNote(next ? '天气城市已保存。' : '已清除，新对话将只显示时间和问候。')
  })

  return <Block title="天气城市" hint="用于新对话、晨报和心情日记。只在你点击时查找本地聊天，查询城市时仅向 Open-Meteo 发送城市名。">
    <div className="flex items-center flex-wrap gap-3 mb-3">
      <strong>{place ? place.name : error ? '城市读取失败' : data ? '还没设置城市' : '正在读取城市…'}</strong>
      {place && <><small>{sources[place.source]}</small>
        <button type="button" disabled={busy} onClick={()=>{if(window.confirm('清除天气城市？新对话将不再显示天气。')) void save(null)}}>清除城市</button></>}
      {error && <button type="button" onClick={()=>void mutate()}>重试</button>}
    </div>
    <form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault(); if(name.trim().length>=2) void search()}}>
      <input aria-label="城市名" className="flex-1" placeholder="输入城市名" value={name} maxLength={50}
        disabled={busy} onChange={e=>choose(e.target.value,'manual')} />
      <button disabled={busy || name.trim().length<2}>查询</button>
      <button type="button" onClick={suggest} disabled={busy}>从聊天中查找</button>
    </form>
    {(busy || note) && <p className="soul-hint" role="status">{busy ? '正在处理…' : note}</p>}
    {problem && <p role="alert">{problem}</p>}
    {suggestions.length>0 && <div className="flex flex-wrap gap-2">
      {suggestions.map(item=><button type="button" key={item.name} disabled={busy} onClick={()=>choose(item.name,'chat')}>
        {item.name}{item.ts && <small> · {new Date(item.ts).toLocaleDateString('zh-CN')}</small>}
      </button>)}
    </div>}
    {cities.map(city=><div className="soul-record flex flex-wrap items-center justify-between gap-2" key={[city.name,city.latitude,city.longitude].join(':')}>
      <span>{city.name}　<small>{city.region}</small></span>
      <button type="button" disabled={busy} onClick={()=>void save({...city,source})}>保存为天气城市</button>
    </div>)}
  </Block>
}
