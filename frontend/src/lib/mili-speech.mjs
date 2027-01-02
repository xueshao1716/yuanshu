import { createStreamingSpeech } from './streaming-speech.mjs';
import { speechChunks, speechText } from './speech-output.mjs';

export const miliVoices = [
  { id: 'suqing', name: '苏晴' },
  { id: 'linxi', name: '林溪' },
  { id: 'luchuan', name: '陆川' },
];
const voiceKey = 'yuanshu_mili_voice';
const validVoice = id => miliVoices.some(voice => voice.id === id);
const unavailable = '米粒语音启动失败，请更新浏览器后重试，或切换朗读通道。';

export function createMiliSpeech({ Worker = globalThis.Worker, storage, createPlayer, timeoutMs = 60000 } = {}) {
  let voice = miliVoices[0].id, worker, seq = 0;
  try {
    const saved = storage?.getItem(voiceKey);
    if (validVoice(saved)) voice = saved;
  } catch {}

  // createStreamingSpeech serializes requests. Reuse a warm worker between
  // phrases, but never reuse a failed or interrupted WASM instance.
  function synthesize(text, { signal, onAudio }) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      try { worker ??= new Worker('/assets/mili-0.3.7/reader.js', { type: 'module' }); }
      catch { reject(new Error(unavailable)); return; }
      const active = worker;
      let settled = false;
      const abort = () => finish(new Error('已停止朗读。'));
      const timer = setTimeout(() => finish(new Error('米粒语音合成超时，请点击朗读重试。')), timeoutMs);
      function finish(error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
        active.onmessage = active.onerror = active.onmessageerror = null;
        if (error) {
          active.terminate();
          worker = undefined;
          reject(error);
        } else resolve();
      }
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) return abort();
      active.onerror = active.onmessageerror = event => {
        event.preventDefault();
        finish(new Error(unavailable));
      };
      active.onmessage = ({ data }) => {
        if (settled || data.id !== id) return;
        if (data.error) return finish(new Error(data.error));
        if (data.done) return finish();
        try { onAudio({ data: data.audio }); } catch (error) { finish(error); }
      };
      try { active.postMessage({ id, text, voice }); } catch { finish(new Error(unavailable)); }
    });
  }

  const stream = createStreamingSpeech({ synthesize, createPlayer });
  return {
    ...stream,
    supported: Boolean(Worker && globalThis.WebAssembly && stream.supported),
    get voice() { return voice; },
    selectVoice(id) {
      if (!validVoice(id) || id === voice) return false;
      stream.stop();
      voice = id;
      try { storage?.setItem(voiceKey, id); } catch {}
      return true;
    },
    speak(id, text) {
      stream.begin(id);
      for (const part of speechChunks(speechText(text))) stream.append(part);
      stream.finish();
    },
  };
}
