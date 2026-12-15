import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = name => readFileSync(new URL('../../frontend/src/' + name, import.meta.url), 'utf8')

test('目标与跟进共用导航，保留跟进深链', () => {
  const nav = src('nav.ts')
  assert.ok(nav.includes("goals: '目标与跟进'"))
  assert.ok(nav.includes("followups: 'goals'"))
  assert.ok(!nav.split('export const RAIL_MORE = [')[1].split(']')[0].includes("'followups'"))
  assert.ok(!src('components/shell/MobileMoreMenu.tsx').includes("route: 'followups'"))
  assert.ok(src('AppLayout.tsx').includes("route: 'followups'"))
  const plan = src('pages/Planning.tsx')
  for (const link of ['#/goals', '#/followups']) assert.ok(plan.includes(link))
})

test('个人页有宽度和边距，默认收起历史与补货表单', () => {
  const css = src('pages/personal.css')
  for (const rule of ['max-width:', 'padding:']) assert.ok(css.includes(rule))
  for (const name of ['Planning', 'AboutMe']) assert.ok(src('pages/' + name + '.tsx').includes('personal-page'))
  assert.ok(!src('pages/Goals.tsx').includes('<details open>'))
  assert.ok(src('pages/Followups.tsx').includes('补货提醒</summary>'))
})

test('关于你汇总所有来源后再显示空态', () => {
  const about = src('pages/AboutMe.tsx')
  assert.ok(about.includes('groups.length === 0'))
  assert.ok(!about.includes('sources.every('))
  assert.ok(about.includes('aria-pressed'))
})
