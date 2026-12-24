// node docs/prototypes/living-space/check-home.mjs --framing <isolated build under tmp>
import assert from 'node:assert/strict'

export const framingSizes = [
  [320,568],[375,420],[390,844],[412,915],[599,740],
  [360,320],[480,360],[568,320],[640,360],[667,375],[844,390],[899,420],[900,420],
  [600,601],[820,640],[899,720],[899,721],[768,1024],[900,1200],[912,1368],
  [900,511],[1366,511],[1440,900],[1920,360],[1920,550],[1920,601]
]

// Wide-image protected area and origin of each phone crop (negative y = extra sky).
const faces = {
  'star-tide':[970,237,1200,530,656,-176],
  'window-reading':[942,265,1170,545,610,0],
  'coast-photo':[826,195,1140,514,550,0],
  'reading-photo':[872,245,1140,525,570,0],
}
export async function checkFraming({page,home,called,pending,width,height,plate,requests}) {
  await home.locator('.ys-sky img').evaluate(img=>img.decode())
  if (pending) await home.locator('.ys-presence button').waitFor()
  const title = await home.locator('h1').getAttribute('title')
  assert(title?.includes(called),'full salutation must remain in title')
  const portrait = width < 600 && height >= width
  const issues = await home.evaluate(async (el,face)=>{
    await document.fonts.ready
    const img = el.querySelector('.ys-sky img')
    const box = img.getBoundingClientRect()
    const style = getComputedStyle(img)
    const [px,py] = style.objectPosition.split(' ').map(v=>parseFloat(v)/100)
    const [left,top,right,bottom,cropX,cropY] = face
    const mobile = img.currentSrc.includes('-portrait')
    const scale = Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight)
    const x = box.left+(box.width-img.naturalWidth*scale)*px-(mobile?cropX*scale:0)
    const y = box.top+(box.height-img.naturalHeight*scale)*py-(mobile?cropY*scale:0)
    const overlaps = r => r.left < x+right*scale && r.right > x+left*scale &&
      r.top < y+bottom*scale && r.bottom > y+top*scale
    const issues = []
    if (style.objectFit!=='cover' || img.naturalWidth!==(mobile?880:1536) || img.naturalHeight!==1024-(mobile?cropY:0) ||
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
    if (innerHeight>=(mobile?550:360) && form.bottom>available+1) issues.push('form clipped by '+Math.round(form.bottom-available)+'px')
    if (el.scrollWidth>el.clientWidth) issues.push('horizontal overflow')
    return issues
  },faces[plate])
  const mask = (plate==='star-tide'?'star':plate)+'-depth-'+(portrait?'portrait':'wide')
  const images = requests.filter(p=>Object.keys(faces).some(name=>p.includes(name)) && !p.includes('-depth-'))
  if (images.length!==1 || !images[0].includes(plate+'-') || images[0].includes('-portrait')!==portrait)
    issues.push('wrong plate: '+images)
  const masks = requests.filter(p=>p.includes('-depth-'))
  if (masks.length!==1 || !masks[0].includes(mask)) issues.push('wrong mask: '+masks)
  const send = home.getByLabel('发送到新对话')
  if (height<(portrait?550:360)) await send.scrollIntoViewIfNeeded()
  const visible = await send.evaluate(node=>{
    const r = node.getBoundingClientRect()
    return r.top>=0 && r.bottom<=node.closest('main').getBoundingClientRect().bottom+1 &&
      [[.5,.5],[.8,.5],[.5,.2],[.5,.8]].every(([x,y])=>
        node.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)))
  })
  if (!visible) issues.push('send not reachable')
  if (pending && [390,640,844,1440].includes(width)) {
    const ratios = await sampleText(page,home)
    console.log(plate,'text contrast',width,ratios)
    for (const [name,ratio] of Object.entries(ratios)) {
      if (!(ratio >= (name==='h1' ? 3 : 4.5))) issues.push(name+' contrast: '+ratio)
    }
  }
  if (pending && plate==='coast-photo' && [320,390,599].includes(width)) await checkDock(page,home)
  return issues
}

// Default and enlarged corner widgets must leave room for the composer.
async function checkDock(page,home) {
  const doll = page.locator('.xiaoyu-widget')
  const button = name=>page.getByRole('button',{name,exact:true})
  const input = home.locator('textarea')
  await input.fill('未发草稿')
  async function composerWidth() {
    for (const control of [button('发送到新对话'),button('附加文件'),home.locator('select')]) {
      await control.click({trial:true})
    }
    assert.equal(await input.inputValue(),'未发草稿')
    return (await home.locator('form').boundingBox()).width
  }
  const normal = await composerWidth()
  await doll.click()
  await button('放大立绘').click()
  await page.keyboard.press('Escape')
  const enlarged = await composerWidth()
  await doll.click()
  await button('隐藏').click()
  await doll.waitFor({state:'detached'})
  const hidden = await composerWidth()
  assert(hidden>normal && normal>enlarged, 'composer should reclaim space when the doll is hidden')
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
