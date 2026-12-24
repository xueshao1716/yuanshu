import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

function source(path) {
  const file = new URL('../src/' + path, import.meta.url)
  assert.ok(existsSync(file), '缺少 ' + path)
  return readFileSync(file, 'utf8')
}
const home = source('pages/Home.tsx')
const css = source('theme/landing.css')
const portrait = '(max-width: 599px) and (orientation: portrait)'
const line = (text, token) => text.split('\n').find(row => row.includes(token))

test('四种共生画面分别选择竖图与光效遮罩，A 版只用横图，换图独立回退', () => {
  const element = line(home, '<HomeArtwork')
  assert.ok(element?.includes('key={sceneArt(scene)}') && element.includes('living={living}'))
  const art = source('components/HomeArtwork.tsx')
  assert.ok(line(art, 'data-depth=')?.includes('living ?'))
  for (const name of ['window-reading','coast-photo','reading-photo']) {
    assert.ok(art.includes(name+'-portrait.webp'))
    for (const size of ['wide','portrait']) assert.ok(css.includes(name+'-depth-'+size+'.webp'))
  }
  assert.ok(art.includes('star-tide-portrait.webp'))
  assert.ok(art.includes("matchMedia('" + portrait + "')"))
  assert.ok(art.includes('const src = showPortrait ? portrait : wide'))
  assert.equal(art.split('<img').length - 1, 1)
  assert.ok(line(art, '<img')?.includes('src={src}'))
  assert.ok(art.indexOf('<img') < art.indexOf('<HomeAtmosphere'))
})

test('横图已加载后再旋转，切换到独立请求，不依赖可能仍为旧横图的 currentSrc', () => {
  const art = source('components/HomeArtwork.tsx')
  assert.ok(art.includes("addEventListener('change'") && art.includes("removeEventListener('change'"))
  assert.ok(art.includes('useSyncExternalStore('))
  assert.ok(line(art, '<img')?.includes('key={src}'))
  assert.ok(!art.includes('currentSrc === portrait'))
})

test('竖图失败后恢复横图及其遮罩，原图也失败时不循环重试', () => {
  const art = source('components/HomeArtwork.tsx')
  assert.ok(art.includes('if (showPortrait) setFallback(true)'))
  assert.ok(line(art, 'const showPortrait')?.includes('living && vertical && !fallback'))
  assert.ok(line(art, 'data-depth=')?.includes("showPortrait ? 'responsive' : 'wide'"))
  assert.ok(art.includes('hidden = true'))
})

test('只在该场景的装饰层设置透明度遮罩，与主图共享焦点、裁切和竖屏条件', () => {
  const mask = css.split('.ys-sky[data-depth] .ys-atmosphere {')[1]?.split('}')[0]
  assert.ok(mask?.includes('mask-mode: alpha'))
  for (const prefix of [' -webkit-', ' ']) {
    assert.ok(mask.includes(prefix + 'mask-image: var(--ys-depth)'))
    assert.ok(mask.includes(prefix + 'mask-position: var(--ys-focus)'))
    assert.ok(mask.includes(prefix + 'mask-size: cover'))
    assert.ok(mask.includes(prefix + 'mask-repeat: no-repeat'))
  }
  assert.ok(css.includes('object-position: var(--ys-focus)'))
  assert.ok(css.includes('star-depth-wide.webp'))
  const mobile = css.split('@media ' + portrait)[1]
  assert.ok(mobile?.includes('[data-depth=responsive]'))
  assert.ok(mobile.includes('star-depth-portrait.webp') && mobile.includes('--ys-focus: 53% 0%'))
  assert.ok(mobile.includes(':not(.keyboard-open)'))
})

test('短屏上移时主图和遮罩仍同时覆盖渐变底边，不截断画面', () => {
  const frame = css.split('.ys-sky[data-depth=responsive] :is(img,.ys-atmosphere) {')[1]?.split('}')[0]
  assert.ok(frame?.includes('top: var(--ys-shift)'))
  assert.ok(frame.includes('height: calc(68% - var(--ys-shift))'))
})

test('小屏共生版长称呼单行省略，完整文字和可访问的标题保留', () => {
  const title = line(home, '<h1')
  assert.ok(title?.includes('>{greeting}</h1>') && title.includes('title={living ? greeting : undefined}'))
  const small = css.split('@media (max-width: 599px) and (max-height: 740px)')[1]?.split('@media')[0]
  assert.ok(small?.includes('.ys-landing[data-presence] .ys-intro { min-width: 0 }'))
  const heading = small.split('.ys-landing[data-presence] .ys-intro h1 {')[1]?.split('}')[0]
  for (const rule of ['white-space: nowrap', 'overflow: hidden', 'text-overflow: ellipsis']) {
    assert.ok(heading?.includes(rule), rule)
  }
})

test('极短竖屏为顶栏下方的眼睛保留空间', () => {
  assert.ok(line(css, '--ys-space:')?.includes('max(52px + 36vw,'))
})
