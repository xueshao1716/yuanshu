const pad = n => String(n).padStart(2,'0')
export const clock = d => pad(d.getHours()) + ':' + pad(d.getMinutes())
export const dateLabel = d => d.getMonth()+1 + '月' + d.getDate() + '日 周' + '日一二三四五六'[d.getDay()]

export function freshWeather(w, now) {
  const age = now - Date.parse(w?.at)
  return !w?.error && Number.isFinite(w?.temp) && !!w.text && w.text !== '—' && age >= 0 && age <= 30*60_000
}

export function greeting(hour, weather) {
  const [hello, line] = hour < 5 || hour >= 23 ? ['夜深了','慢慢说，我在听。']
    : hour < 9 ? ['早安','今天想从哪件小事开始？']
    : hour < 11 ? ['上午好','不着急，我们一件件来。']
    : hour < 14 ? ['中午好','吃过饭了吗？坐下来歇一会儿吧。']
    : hour < 18 ? ['下午好','歇一会儿也好，想聊点什么？']
    : ['晚上好','辛苦了，今天过得怎么样？']
  let words = line
  if (weather?.icon === 'snow') words = '外面飘着雪，记得穿暖一点。'
  else if (['rain','drizzle','storm'].includes(weather?.icon)) words = '外面在下雨，出门记得带伞。'
  else if (weather?.temp <= 3) words = '外面有点冷，记得添件衣服。'
  else if (weather?.temp >= 32) words = '天有点热，喝口水再聊吧。'
  return hello + '，' + words
}
