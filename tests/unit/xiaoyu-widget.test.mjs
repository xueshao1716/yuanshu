import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampFloatingPosition, clampPosition, collapsedPosition, panelPosition, normalizeSkin, normalizeMode, imageForSkin, movedEnough } from '../../frontend/src/components/xiaoyu/widget-state.mjs';

test('mascot clamps saved and dragged positions after viewport shrinks', () => {
  assert.deepEqual(clampPosition({ x: 1400, y: 800 }, { width: 320, height: 600 }), { x: 236, y: 412 });
  assert.deepEqual(clampPosition({ x: NaN, y: -10 }, { width: 320, height: 600 }), { x: 12, y: 12 });
  const tiny = clampPosition({ x: 500, y: 500 }, { width: 80, height: 140 });
  assert.deepEqual(tiny, { x: 12, y: 12 });
});
test('panel stays inside viewport on either edge, including short keyboards', () => {
  for (const width of [320, 390, 1440]) for (const height of [280, 900]) {
    for (const x of [0, width - 100]) for (const y of [0, height - 100]) {
      const panel = panelPosition({ x, y }, { width, height }, 360);
      assert.ok(panel.left >= 12 && panel.left + panel.width <= width - 12);
      assert.ok(panel.top >= 12 && panel.top + panel.maxHeight <= height - 12);
    }
  }
});
test('old skin preferences migrate to the same portrait identity', () => {
  for (const skin of ['chibi', 'doll', 'puppet', 'doll-puppet']) assert.equal(normalizeSkin(skin), 'portrait');
  assert.equal(normalizeSkin('broken'), 'portrait');
  assert.equal(normalizeMode('broken'), 'corner');
  for (const skin of ['doll', 'doll-puppet']) {
    assert.equal(imageForSkin(skin, 'happy'), imageForSkin(skin, 'focused'));
    assert.equal(imageForSkin(skin, 'closed'), imageForSkin(skin, 'open'));
    assert.ok(imageForSkin(skin, 'open').includes('yuanshu-listening'));
  }
});
test('wardrobe presets resolve to local portrait assets', () => {
  for (const id of ['wardrobe-jk', 'wardrobe-skirt', 'wardrobe-trousers', 'wardrobe-collar', 'wardrobe-openai']) {
    assert.equal(normalizeSkin(id), 'portrait-life');
    assert.ok(imageForSkin(id).startsWith('/assets/portraits/yuanshu-wardrobe-'));
  }
});
test('drag detection measures travel from pointer origin, not clamp error', () => {
  assert.equal(movedEnough({ x: 100, y: 100 }, { x: 120, y: 100 }), true);
  assert.equal(movedEnough({ x: 100, y: 100 }, { x: 102, y: 101 }), false);
});
test('collapsed companion stays above the mobile composer and inside the viewport', () => {
  const mobile = collapsedPosition({ width: 390, height: 844 });
  assert.ok(mobile.x >= 12 && mobile.x + 72 <= 378);
  assert.ok(mobile.y >= 12 && mobile.y + 72 <= 844 - 104);
  const landscape = clampFloatingPosition({ x: 9999, y: 9999 }, { width: 844, height: 390 });
  assert.deepEqual(landscape, { x: 760, y: 290 });
});
test('tide closeups cover all six actions with distinct local art', async () => {
  const { existsSync } = await import('node:fs');
  const actions = ['working', 'reading', 'resting', 'listening', 'responding', 'daydreaming'];
  const images = actions.map(a => imageForSkin('portrait-tide', a));
  assert.equal(normalizeSkin('portrait-tide'), 'portrait-tide');
  assert.equal(new Set(images).size, 6);
  for (const src of images) assert.ok(existsSync(new URL('../../frontend/public' + src, import.meta.url)));
  assert.equal(imageForSkin('portrait-tide', 'wave'), imageForSkin('portrait-tide'));
});
test('large and regular portraits use their actual dimensions at either edge', async () => {
  const { widgetSize } = await import('../../frontend/src/components/xiaoyu/widget-state.mjs');
  for (const view of [{width:390,height:844},{width:844,height:390}]) {
    assert.deepEqual(widgetSize(view), {width:72,height:84});
    assert.deepEqual(widgetSize(view,true), {width:100,height:120});
  }
  assert.deepEqual(widgetSize({width:1440,height:900}), {width:132,height:164});
  for (const view of [{width: 1440,height: 900}, {width: 320,height: 568}, {width: 844,height: 390}]) {
    assert.ok(widgetSize(view, true).width > widgetSize(view).width);
    for (const large of [false, true]) {
      const size = widgetSize(view, large);
      const pos = clampPosition({x: 5000,y: 5000}, view, large);
      assert.ok(pos.x + size.width <= view.width - 12);
      assert.ok(pos.y + size.height <= view.height - (view.width <= 600 ? 104 : 28));
      if (view.width > 600) assert.ok(panelPosition(pos, view, 460, large).left + 360 <= pos.x);
    }
  }
});
test('海盐插画 has a transparent WebP for every task and idle gesture', async () => {
  const { readFileSync } = await import('node:fs');
  const { ACTION_LABELS } = await import('../../frontend/src/components/xiaoyu/companion-state.mjs');
  const actions = Object.keys(ACTION_LABELS).filter(a => a !== 'neutral');
  const images = actions.map(a => imageForSkin('portrait-salt', a));
  assert.equal(normalizeSkin('portrait-salt'), 'portrait-salt');
  assert.equal(new Set(images).size, actions.length);
  for (const src of images) {
    const bytes = readFileSync(new URL('../../frontend/public' + src, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8X');
    assert.ok(bytes[20] & 16, 'transparent background');
  }
  assert.equal(imageForSkin('portrait-salt', 'unknown'), imageForSkin('portrait-salt', 'listening'));
});
