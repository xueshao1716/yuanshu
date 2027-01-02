import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { frontendReferences } from '../../engine/update-inventory-features.mjs';

const base = new URL('../../frontend/public/assets/mili-0.3.7/', import.meta.url);
const read = name => readFile(new URL(name, base));

test('Mili worker and wasm-bindgen paths resolve for the 3.18.8 update inventory', async () => {
  const files = new Set(['reader.js']);
  for (const name of files) {
    const bytes = await read(name);
    if (!name.endsWith('.js')) continue;
    for (const ref of frontendReferences(name, bytes.toString())) {
      files.add(ref.replace(/^\.\//, ''));
    }
  }
  assert.ok([...files].some(name => name.endsWith('.wasm')));
});

test('Mili assets match pinned official SIMD release and include upstream notices', async () => {
  const sums = (await read('SHA256SUMS')).toString().trim().split(/\r?\n/);
  assert.equal(sums.length, 7);
  for (const line of sums) {
    const [hash, name] = line.split('  ');
    if (name === 'mili_web_bg.js') assert.equal(hash, 'ac2aa442110bfec8a38425a320da5baf74ff748f326c11a43cb3b5a7894f38be');
    else if (name === 'mili_web_bg.wasm') assert.equal(hash, 'a0ea72d975e96817b281dc63a1b1bee8bd972ba5e324f0922256aab1c257451c');
    else assert.ok(name.includes('-' + hash.slice(0, 10) + '.'));
    assert.equal(createHash('sha256').update(await read(name)).digest('hex'), hash, name);
  }
  for (const name of ['LICENSE', 'NOTICE', 'NOTICE-en_frontend', 'NOTICE-voices']) {
    assert.match((await read(name)).toString(), /Apache License/);
  }
});

test('real local Mili renders distinct, finite 24 kHz PCM for all three voices without a network', async () => {
  const { createReader } = await import(new URL('reader.js', base));
  const loaded = [];
  const speak = await createReader(async name => {
    loaded.push(name);
    return new Uint8Array(await read(name));
  });
  const fingerprints = new Set();
  for (const voice of ['suqing', 'linxi', 'luchuan', 'suqing']) {
    const chunks = [];
    await speak('你好，Hello world！', voice, audio => chunks.push(audio));
    assert.ok(chunks.length);
    const audio = chunks[0];
    assert.ok(audio instanceof Float32Array && audio.length > 2400);
    assert.ok(audio.every(Number.isFinite));
    assert.ok(audio.some(sample => Math.abs(sample) > 0.001));
    fingerprints.add(createHash('sha256').update(audio).digest('hex'));
    if (voice === 'luchuan') assert.equal(fingerprints.size, 3);
  }
  assert.equal(loaded.length, 6, 'reuse WASM, yomi, trunk and previously loaded voices');
  await assert.rejects(speak('测试', 'bad-id', () => {}), /音色/);
});

const tick = () => new Promise(resolve => setImmediate(resolve));
async function fixture(timeoutMs = 5000) {
  const { createMiliSpeech } = await import('../../frontend/src/lib/mili-speech.mjs');
  const workers = [], requests = [], heard = [];
  class Worker {
    constructor(path, options) {
      assert.equal(path, '/assets/mili-0.3.7/reader.js');
      assert.equal(options.type, 'module');
      workers.push(this);
    }
    postMessage(msg) { requests.push(msg); }
    terminate() { this.terminated = true; }
  }
  const storage = new Map();
  const config = { Worker, timeoutMs, storage: {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
  }, createPlayer: () => ({
    supported: true, pendingSeconds: () => 0, stop() {}, unlock() {}, push: data => heard.push(data),
  }) };
  return { speech: createMiliSpeech(config), requests, workers, heard, reload: () => createMiliSpeech(config) };
}

test('local playback is lazy, remembers valid voices, cleans markdown and discards interrupted audio', async () => {
  const { speech, requests, workers, heard, reload } = await fixture();
  assert.equal(workers.length, 0);
  assert.equal(speech.selectVoice('bad'), false);
  assert.equal(speech.selectVoice('linxi'), true);
  assert.equal(reload().voice, 'linxi');
  speech.speak('one', '你好。\n```js\nsecret()\n```');
  await tick();
  assert.equal(requests[0].text, '你好。');
  assert.equal(requests[0].voice, 'linxi');
  const late = workers[0].onmessage;
  speech.setRecording(true);
  assert.ok(workers[0].terminated);
  late({ data: { id: requests[0].id, audio: new Float32Array([1]) } });
  assert.equal(heard.length, 0);
  speech.setRecording(false);
  speech.begin('two'); speech.append('第一句。'); speech.append('第二句。'); speech.finish();
  await tick();
  assert.equal(requests.length, 2);
  const audio = Float32Array.of(0.1);
  workers[1].onmessage({ data: { id: requests[1].id, audio } });
  workers[1].onmessage({ data: { id: requests[1].id, done: true } });
  await tick();
  assert.deepEqual(heard, [audio]);
  assert.equal(requests[2].text, '第二句。');
  assert.equal(workers.length, 2);
  speech.stop();
});

test('failed or timed out workers can be retried locally', async () => {
  const { speech, workers } = await fixture(30);
  speech.speak('one', '测试'); await tick();
  workers[0].onerror({ preventDefault() {} }); await tick();
  assert.match(speech.getSnapshot().error, /重试/);
  speech.speak('two', '重试');
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.match(speech.getSnapshot().error, /超时/);
  assert.ok(workers[1].terminated);
  speech.stop();
});

test('only the same-origin Mili worker receives permission to compile WASM; speech stays opt-in', async () => {
  const src = async path => (await readFile(new URL('../../' + path, import.meta.url))).toString();
  const server = await src('server.mjs');
  assert.match(server, /pathname === ['"]\/assets\/mili-0\.3\.7\/reader\.js['"][^}]{1,250}'wasm-unsafe-eval'/);
  assert.equal(server.split("'wasm-unsafe-eval'").length, 2);
  const ui = await src('frontend/src/components/voice/SpeechSettings.tsx');
  assert.ok(ui.includes('米粒语音 · 本地') && ui.includes('setMiliVoice'));
  const wiring = await src('frontend/src/lib/speech.ts');
  for (const call of ['mili.setRecording(value)', 'mili.stop()', 'mili.unlock()', 'mili.subscribe(fn)', 'let auto = false']) {
    assert.ok(wiring.includes(call), call);
  }
});
