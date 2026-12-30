import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { ArrowUpLeft, CalendarDays, Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Lightbulb, MapPin, MessagesSquare, Palette, Snowflake, Sun, Moon } from 'lucide-react'
import { WeatherApi } from '../../api'
import AvatarPortrait from '../AvatarPortrait'
import BrandMark from '../BrandMark'
import { clock, dateLabel, freshWeather, greeting } from './welcome.mjs'
import './welcome.css'

const prompts = [
  {icon:CalendarDays, label:'帮我安排今天的事情', text:'帮我安排今天的事情'},
  {icon:MessagesSquare, label:'陪我随便聊聊', text:'陪我随便聊聊'},
  {icon:Palette, label:'把我的灵感变成作品', text:'我有一个灵感，想先跟你聊聊。请先听我描述，不要直接执行；理解后再问我想做成什么作品。'},
  {icon:Lightbulb, label:'帮我理清一个问题', text:'帮我理清一个问题'},
]
const icons = { sun:Sun, 'sun-cloud':CloudSun, cloud:Cloud, fog:CloudFog, drizzle:CloudRain, rain:CloudRain, snow:Snowflake, storm:CloudLightning }

function useLocalMinute() {
  const [now,setNow] = useState(()=>new Date())
  useEffect(()=>{
    let timer: number
    function sync() {
      clearTimeout(timer)
      if (document.hidden) return
      const date = new Date()
      setNow(date)
      timer = window.setTimeout(sync, 60000 - date.getTime() % 60000)
    }
    sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>{ clearTimeout(timer); document.removeEventListener('visibilitychange',sync) }
  },[])
  return now
}

export default function ChatWelcome({insert}:{insert:(text:string)=>void}) {
  const now = useLocalMinute()
  const {data:settings} = useSWR('weather-place', WeatherApi.place, {refreshInterval:15*60_000})
  const place = settings?.place
  const {data, error} = useSWR(place ? ['welcome-weather',place.name,place.latitude,place.longitude] : null,
    WeatherApi.configured, {refreshInterval:15*60_000, dedupingInterval:30_000})
  const weather = !error && place && freshWeather(data,Date.now()) && data.place === place.name &&
    data.latitude === place.latitude && data.longitude === place.longitude ? data : null
  const hour = now.getHours()
  const Icon = !weather ? MapPin : weather.icon === 'sun' && (hour >= 19 || hour < 6) ? Moon : icons[weather.icon] || Cloud

  return <section className="welcome-note" aria-label="新对话">
    <div className="welcome-byline">
      <AvatarPortrait className="welcome-portrait" fallback={<BrandMark size={46} />} />
      <div className="welcome-details">
        <time dateTime={now.toISOString()}>{dateLabel(now)}　{clock(now)}</time>
        <a href="#/soul?s=herview" title="设置天气城市">
          <Icon size={16} aria-hidden="true" />
          {place?.name || '设置天气城市'}
          {weather && <span>{weather.text} {weather.temp}°C</span>}
        </a>
        {weather && <small>{clock(new Date(weather.at))} 更新</small>}
      </div>
    </div>
    <h2>{greeting(hour,weather)}</h2>
    <div className="welcome-prompts">
      {prompts.map(({icon:Symbol,label,text})=>
        <button key={label} type="button" onClick={()=>insert(text)} title="填入输入框">
          <Symbol size={18} strokeWidth={1.7} aria-hidden="true" />
          {label}
          <ArrowUpLeft size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  </section>
}
