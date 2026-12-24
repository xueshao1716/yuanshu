// Invoke via check-home.mjs --depth living-dist, using the same isolated routes.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

export async function checkDepth({page,home,mode,requests,width,height,repo,masks:loaded}) {
  const img = home.locator('.ys-sky img')
  const art = () => requests.filter(p=>!p.includes('-depth-') && /star-tide|window-reading|coast-photo|reading-photo/.test(p))
  const masks = () => requests.filter(p=>p.includes('-depth-'))
  const input = home.locator('textarea')
  if (mode === 'depth-missing') {
    await home.locator('[data-depth=wide] img[hidden]').waitFor({state:'attached'})
    await input.fill('仍能起草')
    assert.equal(art().length,2)
    return
  }
  if (mode.endsWith('-fallback')) await home.locator('[data-depth=wide] img').waitFor()
  await img.evaluate(el=>el.decode())
  const portrait = width < 600 && height >= width && mode !== 'depth-fallback'
  const metrics = () => home.evaluate(el=>{
    const image = el.querySelector('.ys-sky img')
    const light = el.querySelector('.ys-atmosphere')
    const box = node => {
      const {x,y,width,height} = node.getBoundingClientRect()
      return [x,y,width,height]
    }
    const style = getComputedStyle(light)
    return {src:image.currentSrc, pos:getComputedStyle(image).objectPosition,
      mask:style.maskImage, focus:style.maskPosition, size:style.maskSize,
      image:box(image),light:box(light),date:box(el.querySelector('.ys-date'))[1],
      input:el.querySelector('form').getBoundingClientRect().bottom, available:el.getBoundingClientRect().bottom}
  })
  const m = await metrics()
  console.log(mode,width,height,art(),masks(),m.image,m.date,m.input,m.available)
  if (mode.startsWith('depth-photo')) {
    const fallback = mode.endsWith('-fallback')
    assert.equal(art().length,fallback ? 2 : 1)
    assert.equal(m.src.includes('coast-photo-portrait'),!fallback)
    assert.match(m.mask,fallback ? /coast-photo-depth-wide/ : /coast-photo-depth-portrait/)
    assert.equal(m.pos,m.focus)
    assert.deepEqual(m.image,m.light)
    await input.fill('场景独立回退')
    await home.getByTitle('切换场景').click()
    await home.locator('img[src*="reading-photo-portrait"]').evaluate(el=>el.decode())
    const next = await metrics()
    assert.match(next.mask,/reading-photo-depth-portrait/)
    assert.equal(next.pos,next.focus)
    assert.deepEqual(next.image,next.light)
    assert.equal(await input.inputValue(),'场景独立回退')
    assert(!masks().some(path=>path.includes('star-depth')))
    return
  }
  assert.equal(m.src.includes('star-tide-portrait'),portrait)
  assert.equal(art().length, mode === 'depth-fallback' ? 2 : 1)
  assert.match(m.mask,portrait ? /star-depth-portrait/ : /star-depth-wide/)
  assert.equal(m.pos,m.focus)
  assert.equal(m.size,'cover')
  assert.deepEqual(m.image,m.light)
  if (mode !== 'depth-fallback') assert.equal(masks().length,1)
  const expected = masks().find(path=>m.mask.includes(path))
  assert(expected, 'missing request for the selected mask')
  if (mode === 'depth-mask') assert(!loaded.has(expected))
  else {
    if (!loaded.has(expected)) await page.waitForResponse(r=>r.ok() && r.url().endsWith(expected))
    assert(loaded.has(expected), 'mask returned no successful response')
  }
  if (portrait) {
    const [,y,w,h] = m.image
    const scale = Math.max(w/880,h/1200)
    // In the new plate the lower edge of the face sits near y=720.
    assert(y+720*scale <= m.date+1, 'date overlaps lower face')
    assert(y+415*scale >= 50, 'eyes under header')
    if (height >= 550) assert(m.input<=m.available+1, 'composer obscured')
    else {
      const send = home.getByLabel('发送到新对话')
      await send.scrollIntoViewIfNeeded()
      const rect = await send.boundingBox()
      assert(rect && rect.y >= 0 && rect.y+rect.height<=m.available+1, 'send not reachable')
      await home.evaluate(el=>el.scrollTop=0)
    }
  }
  if (mode === 'depth-rotate-fail') {
    const failure = page.waitForEvent('requestfailed', r=>r.url().includes('star-tide-portrait'))
    await page.setViewportSize({width:390,height:844})
    await failure
    await page.waitForFunction(()=>document.querySelector('.ys-sky img').complete)
    await home.locator('[data-depth=wide] img').waitFor({timeout:2500})
    await img.evaluate(el=>el.decode())
    const reverted = await metrics()
    assert.match(reverted.mask,/star-depth-wide/)
    assert(!reverted.src.includes('portrait'))
    assert.equal(reverted.focus,reverted.pos)
  }
  if (process.env.YUANSHU_CAPTURE_HOME && mode === 'depth')
    await page.screenshot({path:resolve(repo,'tmp','coast-depth-'+width+'.png')})
  if ((width === 390 && height === 844 || width === 1440) && mode === 'depth') await sampleLight(page,m,portrait)
  if (width !== 390 || mode !== 'depth') return
  await input.fill('旋转时留下的草稿')
  for (const [w,h,vertical] of [[844,390,false],[390,844,true]]) {
    await page.setViewportSize({width:w,height:h})
    await page.waitForFunction(vertical=>{
      const img = document.querySelector('.ys-sky img')
      return img.complete && img.currentSrc.includes('portrait')===vertical
    }, vertical)
    await img.evaluate(el=>el.decode())
    const after = await metrics()
    assert.equal(after.mask.includes('portrait'),vertical)
    assert.equal(after.pos,after.focus)
    assert.deepEqual(after.image,after.light)
    assert.equal(await input.inputValue(),'旋转时留下的草稿')
  }
  await page.evaluate(()=>document.documentElement.classList.add('keyboard-open'))
  assert(!await home.locator('.ys-date').isVisible())
  assert(await input.isVisible())
  await page.evaluate(()=>document.documentElement.classList.remove('keyboard-open'))
  await home.getByTitle('切换场景').click()
  await img.evaluate(el=>el.decode())
  const reading = await metrics()
  assert.match(reading.src,/window-reading/)
  assert.match(reading.mask,/window-reading-depth-portrait/)
  assert.equal(reading.pos,reading.focus)
  assert.deepEqual(reading.image,reading.light)
  await home.getByTitle('切换场景').click()
  await home.getByText('切回 A 版').click()
  await img.evaluate(el=>el.decode())
  assert(!(await img.evaluate(el=>el.currentSrc)).includes('portrait'))
  assert.equal(await home.locator('.ys-atmosphere').count(),0)
  assert.equal(await input.inputValue(),'旋转时留下的草稿')
}

// An opaque test light makes reversed alpha or a missing mask unambiguous.
// Read composited screen pixels, not just the declarations that produced them.
async function sampleLight(page,m,portrait) {
  const [left,top,w,h] = m.image
  const scale = portrait ? Math.max(w/880,h/1200) : Math.max(w/1536,h/1024)
  const x = left + (w-(portrait ? 880 : 1536)*scale)*(portrait ? .53 : .68)
  const y = top + (h-(portrait?1200:1024)*scale)*(portrait?0:.22)
  const point = (px,py) => [Math.round(x+px*scale),Math.round(y+py*scale)]
  const face = portrait ? point(470,480) : point(1126,304)
  const sky = portrait ? point(100,300) : point(670,180)
  const shot = async color => {
    const sheet = await page.addStyleTag({content:
      '.ys-atmosphere{background:'+color+'!important}.ys-atmosphere::before,.ys-atmosphere i{display:none!important}'})
    try {
      const data = await page.screenshot({animations:'disabled'})
      return await page.evaluate(async ({data,points})=>{
        const img = new Image()
        img.src = 'data:image/png;base64,'+data
        await img.decode()
        const ctx = document.createElement('canvas').getContext('2d')
        return points.map(([x,y])=>{
          ctx.drawImage(img,x-3,y-3,7,7,0,0,7,7)
          const bytes = ctx.getImageData(0,0,7,7).data
          return Array.from(bytes).filter((_,i)=>i%4!==3).reduce((a,b)=>a+b)/(49*3)
        })
      },{data:data.toString('base64'),points:[face,sky]})
    } finally { await sheet.evaluate(el=>el.remove()) }
  }
  const dark = await shot('black')
  const lit = await shot('white')
  const delta = lit.map((value,i)=>Math.abs(value-dark[i]))
  console.log('Light change [face, sky]',delta)
  assert(delta[0]<2 && delta[1]>50, 'Light must affect the sky but leave the face intact')
}
