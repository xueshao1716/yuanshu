// Speech only. All inputs except the local text come from the same static release.
import init, { Mili, reserve, wasm_memory } from './simd-ac2aa44211.js';

const adapters = new Map([
  ['suqing', 'suqing-0bda8bbb64.film.gguf'],
  ['linxi', 'linxi-7165b0314f.film.gguf'],
  ['luchuan', 'luchuan-6e58988e78.film.gguf'],
]);

async function download(name) {
  const response = await fetch(new URL(name, import.meta.url), { mode: 'same-origin', redirect: 'error' });
  if (!response.ok) throw new Error('米粒资源加载失败，请检查工作台连接后重试。');
  return new Uint8Array(await response.arrayBuffer());
}

function copy(bytes) {
  const at = reserve(bytes.length);
  new Uint8Array(wasm_memory().buffer, at, bytes.length).set(bytes);
}

export async function createReader(load = download) {
  const [wasm, yomi, trunk] = await Promise.all([
    load('simd-a0ea72d975.wasm'), load('yomi-fe32d8f5f5.gguf'), load('trunk-7d906c8c84.gguf'),
  ]);
  await init({ module_or_path: wasm });
  const model = new Mili();
  model.load_yomi(yomi);
  copy(trunk);
  model.load_trunk();
  if (model.sample_rate() !== 24000) throw new Error('米粒模型版本不匹配。');
  const voices = new Map();
  return async function speak(text, voice, emit) {
    if (!adapters.has(voice)) throw new Error('未知米粒音色。');
    if (!voices.has(voice)) {
      copy(await load(adapters.get(voice)));
      voices.set(voice, model.load_adapter());
    }
    for (const { symbols, tones, default_speed = 1 } of JSON.parse(model.read(text))) {
      const speed = Math.min(4, Math.max(0.25, default_speed));
      const speech = model.speak(symbols, Uint8Array.from(tones), voices.get(voice), speed, 0, 0);
      try { emit(speech.audio()); } finally { speech.free(); }
    }
  };
}

// The streaming queue sends one phrase at a time. Cancellation terminates this
// worker, including synchronous WASM work that cannot consume an abort event.
if (typeof WorkerGlobalScope !== 'undefined') {
  let reader;
  self.onmessage = async ({ data: { id, text, voice } }) => {
    try {
      reader ??= await createReader();
      await reader(text, voice, audio => self.postMessage({ id, audio }, [audio.buffer]));
      self.postMessage({ id, done: true });
    } catch (error) {
      const message = error instanceof WebAssembly.CompileError
        ? '此浏览器不支持米粒所需的 WebAssembly SIMD，请更新浏览器或切换朗读通道。'
        : '米粒语音加载或合成失败，请检查工作台连接后重试，或切换朗读通道。';
      self.postMessage({ id, error: message });
    }
  };
}
