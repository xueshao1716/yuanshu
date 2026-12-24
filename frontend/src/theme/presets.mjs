export function artSize(provider,vertical) {
  if (['minimax','aliyun-bailian','cloudflare-ai','volces-ark'].includes(provider))
    return vertical?'832x1472':'1472x832'
  return vertical?'1024x1536':'1536x1024'
}

function create(name, tone, material, light, dark) {
  const colors = ([bg,text,accent])=>({bg,text,accent})
  return { version:1,name,tone,material,motion:'system',step:.045,light:colors(light),dark:colors(dark) }
}

export const presets = [
  create('苍穹远航','dark','glass',['#eef5fa','#192a42','#145277'],['#0b1b32','#eef6ff','#7dd5ed']),
  create('黑曜机能','dark','paper',['#eef0ec','#1a201f','#36520d'],['#14171a','#f1f4ef','#b9e26c']),
  create('云巅执事','dark','glass',['#f5f3ec','#202530','#684523'],['#202432','#f7f4e8','#e9c48d']),
  create('山河入墨','light','paper',['#f5f3ec','#1a2d2c','#873930'],['#182827','#e7eee8','#f6a89e']),
  create('晨光白昼','light','glass',['#fff8f1','#402a28','#8f3927'],['#352421','#fff4df','#ffba8c']),
  create('林间来信','light','paper',['#f2f7eb','#1e322a','#235739'],['#152c22','#eff6e7','#aedb94']),
]
export const briefs = [
  '苍穹远航，远洋探险船穿过蓝灰色海雾，辽阔无人',
  '黑曜机能，磨砂黑钛合金的几何建筑，细小青柠色导光线，无人',
  '云巅执事，成熟男性管家，深蓝三件套西装，云海之上的观景长廊，金色晨光',
  '山河入墨，朱砂色落日与水墨山河，宣纸留白，无人',
  '晨光白昼，晨光漫过亚麻窗帘与浅色木桌，清透柔和，无人',
  '林间来信，银杏林深处一间木屋，薄雾微光，无人',
]
export function extractPalette(rgb) {
  const tint = (target,mix) => '#' + Array.from(rgb,c=>Math.round(c*(1-mix)+target*mix).toString(16).padStart(2,'0')).join('')
  return {
    light:{bg:tint(255,.93), text:tint(0,.84), accent:tint(0,.61)},
    dark:{bg:tint(0,.86), text:tint(255,.94), accent:tint(255,.65)},
  }
}
