/** Shared by renderer and server. Never interpolate package strings into CSS selectors or HTML. */
function check(ok, reason) {
  if (!ok) throw new TypeError(reason)
}
function fields(value, names) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(k => names.includes(k)), '主题包含不支持的字段')
}
function luminance(hex) {
  check(typeof hex === 'string' && /^#[a-f0-9]{6}$/i.test(hex), '请使用六位十六进制颜色')
  const [r,g,b] = hex.slice(1).match(/../g).map(pair => {
    const c = parseInt(pair,16)/255
    return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4
  })
  return .2126*r + .7152*g + .0722*b
}
function palette(p, light) {
  fields(p,['bg','text','accent'])
  const bg = luminance(p.bg)
  check(light ? bg >= .65 : bg <= .15, light ? '浅色背景太暗' : '深色背景太亮')
  for (const key of ['text','accent']) {
    const ink = luminance(p[key])
    check((Math.max(bg,ink)+.05)/(Math.min(bg,ink)+.05) >= 4.5,
      (light ? '浅色' : '深色') + (key === 'text' ? '正文' : '主色') + '对比度不足 4.5:1')
  }
}
function artwork(value) {
  // Only static, single-chunk lossy WebP from canvas. Limit compressed and decoded dimensions.
  const prefix='data:image/webp;base64,'
  check(typeof value === 'string' && value.length <= 800000 && value.startsWith(prefix)
    && /^[a-z0-9+/]+={0,2}$/i.test(value.slice(prefix.length)), '背景需为压缩后的 WebP')
  const data = atob(value.slice(prefix.length))
  const u = (at, n) => Array.from(data.slice(at,at+n)).reduceRight((v,c)=>v*256+c.charCodeAt(0),0)
  check(data.length >= 30 && data.startsWith('RIFF') && u(4,4)+8 === data.length &&
    data.slice(8,16) === 'WEBPVP8 ' && u(16,4)+20+(u(16,4)%2) === data.length &&
    u(23,3) === 0x2a019d && [26,28].every(pos=>u(pos,2)>0 && u(pos,2)<=2560), '背景格式或尺寸不支持')
}
export function validatePack(p) {
  fields(p,['version','name','light','dark','step','tone','motion','material','desktop','mobile'])
  check(p.version === 1,'不支持的主题包版本')
  check(typeof p.name === 'string' && p.name.length <= 32 && /^[\p{L}\p{N}][\p{L}\p{N} ·_-]*$/u.test(p.name) &&
    p.name === p.name.trim(),'主题名限 1–32 个文字、数字、空格或 ·_-')
  check(['dark','light'].includes(p.tone) && ['off','system'].includes(p.motion)
    && ['paper','glass'].includes(p.material), '不支持的外观选项')
  check(Number.isFinite(p.step) && p.step >= .02 && p.step <= .08,'层级密度应为 0.02 至 0.08')
  palette(p.light,true)
  palette(p.dark,false)
  if ('desktop' in p) artwork(p.desktop)
  if ('mobile' in p) artwork(p.mobile)
  return p
}
