import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as emotion from '../src/lib/emotion-snapshot.mjs'

const state = { valence: .8, arousal: .65, dominance: .5, intensity: .6, primary: 'happy', tags: [] }
const snapshot = { sourceKind: 'dialogue', observedAt: 900, servedAt: 1000, status: 'observed', state }
const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
const tide = values => emotion.emotionTide({ ...snapshot, state: { ...state, ...values } }, 'observed')

test('已观测情绪共用公仔潮色，唤醒度只调整波形和原有波速', () => {
  assert.equal(typeof emotion.emotionTide, 'function')
  const warm = tide({})
  const quiet = tide({ arousal: -.8 })
  const cool = tide({ valence: -.6, primary: 'sad' })
  assert.equal(warm.tone, 'warm')
  assert.equal(cool.tone, 'cool')
  assert.equal(tide({ valence: .2, primary: 'calm' }).tone, 'calm')
  assert.notEqual(warm.style['--sea'], cool.style['--sea'])
  assert.equal(quiet.style['--sea'], warm.style['--sea'])
  assert.ok(parseFloat(quiet.style['--swell']) > parseFloat(warm.style['--swell']))
  assert.ok(Math.max(...quiet.bars) < Math.max(...warm.bars))
  assert.equal(warm.bars.length, 7)
  assert.ok(warm.bars.every(h => h >= 2 && h <= 22))
})

test('过期、缺测、失联、非法数值与风险冲突一律退回同一个中性波形', () => {
  assert.equal(typeof emotion.emotionTide, 'function')
  const neutral = emotion.emotionTide(null, 'unavailable')
  assert.equal(neutral.tone, 'neutral')
  for (const status of ['unavailable', 'historical', 'stale', 'unknown', emotion.emotionConnectionStatus(snapshot, 62000)]) {
    assert.deepEqual(emotion.emotionTide(snapshot, status), neutral)
  }
  for (const invalid of [{ sourceKind: 'historical' }, { observedAt: null }, { state: null }]) {
    assert.deepEqual(emotion.emotionTide({ ...snapshot, ...invalid }, 'observed'), neutral)
  }
  for (const invalid of [{ valence: NaN }, { valence: 1.01 }, { arousal: '0' }, { dominance: Infinity },
    { tags: {} }, { tags: ['alert_risk', 'task_accomplish'] }, { tags: ['user_frustrated'] }, { tags: ['task_accomplish'] },
    { intensity: 7 }, { primary: 'angry' }, { primary: 'unknown' }]) {
    assert.deepEqual(tide(invalid), neutral)
  }
})

const empty = { status: 'unavailable', state: null, observedAt: null, servedAt: 1000, sourceKind: 'none' }

test('无记录后离线仍为暂无观测，只有已有记录才可标记失联', () => {
  assert.equal(emotion.emotionConnectionStatus(empty, 2000, null), 'unavailable')
  assert.equal(emotion.emotionConnectionStatus(snapshot, 2000, null), 'stale')
  assert.ok(read('lib/useXiaoyuEmotion.ts').includes('error || !navigator.onLine ? null : data?.receivedAt'))
})

test('无记录超过 60 秒不虚构上次记录', () => {
  assert.equal(emotion.emotionConnectionStatus(empty, 61001), 'unavailable')
  assert.equal(emotion.emotionConnectionStatus(snapshot, 61001), 'stale')
})

test('失联时面板标为历史，风险冲突时不把开心或交付当成当前状态', () => {
  const hook = read('lib/useXiaoyuEmotion.ts')
  assert.ok(hook.split('\n').some(line => line.includes('const status') && line.includes('error') && line.includes('navigator.onLine')))
  const panel = read('components/xiaoyu/TideScene.tsx')
  assert.ok(panel.includes('连接中断 · 上次记录') && panel.includes('历史记录'))
  assert.ok(panel.includes('<time dateTime={stamp.toISOString()}'))
})

test('任务标签从实时转为失联或历史后，详情不能重新显示交付达成', () => {
  const record = { ...snapshot, state: { ...state, primary: 'neutral', tags: ['task_accomplish'] } }
  for (const status of ['observed', 'stale', 'historical']) {
    assert.equal(emotion.emotionTide(record, status).tone, 'neutral')
  }
  const lines = read('components/xiaoyu/TideScene.tsx').split('\n')
  assert.ok(lines.some(line => line.includes("const showLabel = status === 'observed' && tide.tone !== 'neutral'")))
  assert.ok(lines.some(line => line.includes('mood-current') && line.includes("showLabel ? meta.label : '潮汐'")))
})

test('聊天中性潮汐同时切断原始标签、悬停提示、读屏文字及灵珠波色', () => {
  const chat = read('components/chat/ChatArea.tsx')
  const lines = chat.split('\n')
  assert.ok(lines.some(line => line.includes("const orbEmotion = companionEmotion.tide.tone === 'neutral' ? null : companionEmotion")))
  assert.ok(lines.some(line => line.includes("orbEmotion ? emoTooltip(orbEmotion.state, orbEmotion.meta) : '情绪潮汐'")))
  assert.ok(lines.some(line => line.includes('tide-label') && line.includes("orbEmotion?.meta.label ?? '潮汐'")))
  const orb = lines.find(line => line.includes('<MoodOrb '))
  assert.ok(orb?.includes('state={orbEmotion?.state}') && orb.includes('label={orbTitle}'))
  assert.ok(orb.includes('key={orbEmotion ?'), '切换中性时不保留上一个动画的色相和辉光')
  assert.ok(chat.includes('title={`${orbTitle} · 情绪与声音设置`}'))
  assert.ok(chat.includes('emotion={companionEmotion}'), '详情的原始观测和动作仍然保留')
})

test('三处直接消费共享快照，不另取情绪、不改动作与隐藏开关', () => {
  const header = read('components/shell/StudioHeader.tsx')
  const sky = read('components/HomeAtmosphere.tsx')
  const portrait = read('components/xiaoyu/PortraitState.tsx')
  for (const src of [header, sky, portrait]) {
    assert.ok(src.split('\n').some(line => line.includes('data-tide=') && line.includes('tide.tone')))
    for (const token of ['useXiaoyuEmotion()', 'EmotionApi.', 'useSWR(', 'setInterval(']) assert.ok(!src.includes(token))
  }
  assert.ok(header.includes('tide.bars.map') && header.includes('useCompanionContext()'))
  assert.ok(sky.includes('useCompanionContext()'))
  assert.ok(portrait.includes('data-action={action}'))
  assert.ok(read('components/xiaoyu/CompanionProvider.tsx').includes('{enabled && <XiaoyuWidget'))
})

test('仅空闲时让情绪参与环境光；工作、确认与时段有各自的光色', () => {
  const rules = read('theme/home-atmosphere.css').split('}').filter(rule => rule.includes('var(--sea)'))
  assert.ok(rules.length)
  assert.ok(rules.every(rule => rule.includes('[data-presence=idle]') && rule.includes('[data-tide') && !rule.includes('animation:')))
  assert.ok(read('theme/studio.css').split('}').some(rule => rule.includes('.ys-mood') && rule.includes('var(--sea)')))
})
