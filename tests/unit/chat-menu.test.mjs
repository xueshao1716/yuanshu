import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as caps from '../../shared/model-capabilities.mjs';

const src = path => readFileSync(new URL('../../frontend/src/' + path, import.meta.url), 'utf8');
const list = [
  { provider: 'one', id: 'text' },
  { provider: 'one', id: 'flux/dev' },
  { provider: 'one', id: 'vision', capabilities: ['vision', 'chat'] },
  { provider: 'two', id: 'text' },
  { provider: 'one', id: 'wan2.5-t2v' },
  { provider: 'one', id: 'image-chat', capabilities: { image: true, chat: true } },
  { provider: 'one', id: 'voice-tts' },
  { provider: 'one', id: 'voice-realtime' },
  { provider: 'one', id: 'whisper-1' },
  { provider: 'one', id: 'hidden', mediaOnly: true, capabilities: { chat: true } },
  { provider: 'one', id: 'disabled', enabled: false },
  { provider: 'one', id: 'special', capabilities: { chat: false } },
];
test('chat menus preserve order, providers, vision and mixed chat; specialist routing stays enabled', () => {
  const choices = list.filter(caps.isChatMenuModel);
  assert.deepEqual(choices, [list[0], list[2], list[3], list[5]]);
  assert.equal(caps.isChatSelectable(list[1]), true);
  assert.equal(caps.isChatSelectable(list[4]), true);
  assert.equal(caps.homeChatModel(choices, 'one/flux/dev'), 'auto/auto');
  assert.equal(caps.homeChatModel(choices, 'two/text'), 'two/text');
  assert.equal(caps.homeChatModel([], 'one/text'), 'auto/auto');
});

test('home displays and sends the same choice after catalog load, chat still labels a legacy selection', () => {
  const home = src('pages/Home.tsx'), chat = src('components/chat/ChatArea.tsx');
  const menu = src('components/models-ui/ModelSelect.tsx');
  for (const page of [home, menu]) assert.ok(page.includes('models.filter(isChatMenuModel)'));
  assert.ok(menu.includes('models.find(') && menu.includes('modelLabel(m)'));
  assert.ok(menu.includes('setCurrentModel(prev)'));
  assert.ok(home.includes('value={homeModel}') && home.includes('model: homeModel'));
  assert.ok(home.includes('setCurrentModel(homeModel)') && home.includes('refreshModels()'));
  const guard = home.indexOf("modelStatus !== 'ready'");
  assert.ok(guard >= 0 && guard < home.indexOf('await SessionsApi.create()'));
  assert.ok(chat.includes('launch.model') && chat.includes("model: modelKey === 'auto/auto' ? undefined : modelKey"));
});
