// node docs/prototypes/living-space/check-home.mjs --framing <isolated build under tmp>
import assert from 'node:assert/strict'

export const framingSizes = [
  [360,320],[480,360],[568,320],[640,360],[667,375],[844,390],[899,420],[900,420],
  [600,601],[820,640],[899,720],[899,721],[768,1024],[900,1200],[912,1368],
  [900,511],[1366,511],[1440,900],[1920,360],[1920,550],[1920,601]
]

export async function checkFraming({page,home,called,pending,width,height}) {
  await home.locator('[data-depth=wide] img').evaluate(img=>img.decode())
  if (pending) await home.locator('.ys-presence button').waitFor()
  const title = await home.locator('h1').getAttribute('title')
  assert(title?.includes(called),'full salutation must remain in title')
  const issues = await home.evaluate(async el=>{
    await document.fonts.ready
    const img = el.querySelector('.ys-sky img')
    const box = img.getBoundingClientRect()
    const style = getComputedStyle(img)
    const [px,py] = style.objectPosition.split(' ').map(v=>parseFloat(v)/100)
    // Project the protected face area from the 1536×1024 wide illustration.
    const scale = Math.max(box.width/1536,box.height/1024)
    const x = box.left+(box.width-1536*scale)*px
    const y = box.top+(box.height-1024*scale)*py
    const overlaps = r => r.left < x+1200*scale && r.right > x+970*scale &&
      r.top < y+530*scale && r.bottom > y+237*scale
    const issues = []
    if (style.objectFit!=='cover' || img.naturalWidth!==1536 || img.naturalHeight!==1024 ||
        !Number.isFinite(x+y)) issues.push('unexpected illustration geometry')
    const mast = document.querySelector('.ys-mast').getBoundingClientRect()
    if (el.querySelector('.ys-date').getBoundingClientRect().top < mast.bottom) issues.push('date under header')
    for (const node of el.querySelectorAll('.ys-date,h1,.ys-presence button,.ys-quick button,form')) {
      const rect = node.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(node)
      // Ignore only the portion actually clipped by the ellipsis, not the heading's empty space.
      const visible = r => overlaps({...r.toJSON(),right:getComputedStyle(node).overflowX==='hidden'
        ? Math.min(rect.right,r.right) : r.right})
      const hit = node.matches('form,button') ? overlaps(rect) : Array.from(range.getClientRects()).some(visible)
      if (hit) issues.push((node.className || node.tagName)+' covers face')
    }
    const form = el.querySelector('form').getBoundingClientRect()
    const available = el.getBoundingClientRect().bottom
    if (innerHeight>=360 && form.bottom>available+1) issues.push('form clipped by '+Math.round(form.bottom-available)+'px')
    if (el.scrollWidth>el.clientWidth) issues.push('horizontal overflow')
    return issues
  })
  const send = home.getByLabel('发送到新对话')
  if (height<360) await send.scrollIntoViewIfNeeded()
  const visible = await send.evaluate(node=>{
    const r = node.getBoundingClientRect()
    return r.top>=0 && r.bottom<=node.closest('main').getBoundingClientRect().bottom+1 &&
      node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  })
  if (!visible) issues.push('send not reachable')
  if (pending && (width===640 || width===844)) {
    const ratios = await sampleText(page,home)
    console.log('Star text contrast',width,ratios)
    for (const [name,ratio] of Object.entries(ratios)) {
      if (!(ratio >= (name==='h1' ? 3 : 4.5))) issues.push(name+' contrast: '+ratio)
    }
  }
  return issues
}

// A star can sit directly behind a glyph. Compare the resolved text color with
// the actual backdrop at glyph pixels, not with the theme's solid base color.
async function sampleText(page,home) {
  const selector = '.ys-date,h1,.ys-presence button'
  await page.waitForLoadState('networkidle')
  const shot = async () => (await page.screenshot({animations:'disabled'})).toString('base64')
  const normal = await shot()
  const sheet = await page.addStyleTag({content:selector+'{visibility:hidden!important}'})
  let backdrop
  try { backdrop = await shot() } finally { await sheet.evaluate(el=>el.remove()) }
  return home.evaluate(async (el,{normal,backdrop,selector})=>{
    async function pixels(data) {
      const img = new Image()
      img.src = 'data:image/png;base64,'+data
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return ctx.getImageData(0,0,img.width,img.height).data
    }
    const [text,bg] = await Promise.all([normal,backdrop].map(pixels))
    const light = rgb => {
      const [r,g,b] = rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      return .2126*r+.7152*g+.0722*b+.05
    }
    const ratios = {}
    for (const name of selector.split(',')) {
      const node = el.querySelector(name)
      const rect = node.getBoundingClientRect()
      const [r,g,b,a=1] = getComputedStyle(node).color.match(/[\d.]+/g).map(Number)
      let min = Infinity
      for (let y=Math.ceil(rect.top);y<rect.bottom;y++) for (let x=Math.ceil(rect.left);x<rect.right;x++) {
        const i = (y*innerWidth+x)*4 // framing fixtures use deviceScaleFactor 1
        if (text[i]-bg[i]<20) continue
        const base = Array.from(bg.subarray(i,i+3))
        const ink = [r,g,b].map((v,j)=>v*a+base[j]*(1-a))
        min = Math.min(min,light(ink)/light(base))
      }
      ratios[name] = Number.isFinite(min) ? min : 0
    }
    return ratios
  },{normal,backdrop,selector})
}
