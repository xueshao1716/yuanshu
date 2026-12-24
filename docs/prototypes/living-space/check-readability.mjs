import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'

export async function checkReadability({page,mode,width,repo,before}) {
  const base='http://127.0.0.1:58888/#/'
  const name=before ? mode+'-before' : mode
  await page.clock.setFixedTime(new Date(2026,11,23,19,30))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(base+'home')
  const reminder=page.getByRole('button',{name:/6\s*件事等你确认/})
  await reminder.click({trial:true})
  if (mode === 'readability-classic') {
    assert.equal(await page.locator('html').getAttribute('data-scene'),null)
    const dot=await reminder.locator('i').boundingBox()
    assert.deepEqual([dot.width,dot.height],[6,6], '经典主题沿用原提醒点')
    console.log(name,width,'dot',dot.width,dot.height)
    return
  }
  assert.equal(await page.locator('html').getAttribute('data-scene'),mode.split('-')[1])
  await page.locator('.ys-sky img').evaluate(img=>img.decode())
  await reminder.screenshot({path:resolve(repo,'tmp',name+'-reminder-'+width+'.png'),animations:'disabled'})
  const dot=await reminder.locator('i').boundingBox()
  const target=await reminder.boundingBox()
  const dots=await page.locator('.ys-dots i').first().boundingBox()
  console.log(name,width,'dot',dot.width,dot.height,'button',target.width,target.height)
  await page.goto(base+'chat')
  if(width<900) await page.getByRole('button',{name:'打开会话列表'}).click()
  const sidebar=page.locator('.session-sidebar:visible')
  await sidebar.locator('.session-select').nth(1).waitFor()
  await page.waitForLoadState('networkidle')
  await sidebar.screenshot({path:resolve(repo,'tmp',name+'-'+width+'.png'),animations:'disabled'})
  const rows=await sidebar.evaluate(el=>{
    // Let the browser resolve color-mix() and composite the selected row over the scene.
    const ctx=document.createElement('canvas').getContext('2d')
    const luminance=()=>{
      const linear=Array.from(ctx.getImageData(0,0,1,1).data,byte=>byte/255)
        .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722
    }
    const paint=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return luminance()+.05}
    const measure=(title,row)=>{
      const c=getComputedStyle(title)
      paint(getComputedStyle(el).backgroundColor)
      const bg=paint(getComputedStyle(row).backgroundColor)
      const fg=paint(c.color)
      return {active:row.dataset.active,size:c.fontSize,ratio:+(Math.max(fg,bg)/Math.min(fg,bg)).toFixed(2)}
    }
    const group=el.querySelector('button[aria-expanded] span')
    return {
      group:measure(group,group.parentElement),
      titles:[...el.querySelectorAll('.session-row')].map(row=>measure(row.querySelector('.session-select .truncate'),row))
    }
  })
  console.log(rows)
  assert.deepEqual(rows.titles.map(r=>r.active).sort(),['false','true'])
  assert(rows.group.ratio>=4.5 && rows.titles.every(r=>r.ratio>=4.5))
  assert(dots.width===6 && target.height>=44)
  if (!before) {
    assert(rows.titles.every(r=>parseFloat(r.size)>=14))
    assert(dot.width>=9 && dot.height>=9)
  }
}

// Use the original pixels from the two isolated fixtures, with no production data.
export async function compare({browser,repo,mode}) {
  const page=await browser.newPage({viewport:{width:576,height:480}})
  try {
    const src=async file=>'data:image/png;base64,'+(await readFile(resolve(repo,'tmp',file+'-1440.png'))).toString('base64')
    const panels=await Promise.all([mode+'-before',mode].map(async (name,i)=>
      '<section><h3>'+(i?'调整后':'调整前')+'</h3><div><img src="'+await src(name)+'"></div>'+
      '<img src="'+await src(name+'-reminder')+'"></section>'))
    await page.setContent(`<meta charset="utf-8"><style>
      body{margin:0;background:#081421;color:#e6eef6;font:14px "Microsoft YaHei",sans-serif}
      main{display:flex;gap:24px;justify-content:center;padding:20px}
      h3{margin:0 0 12px;font-size:15px;font-weight:500}
      div{height:316px;overflow:hidden;margin-bottom:12px}
      img{display:block;margin:auto}
    </style><main>${panels.join('')}</main>`)
    await page.locator('main').screenshot({path:resolve(repo,'tmp',mode+'-compare.png')})
  } finally { await page.close() }
}
