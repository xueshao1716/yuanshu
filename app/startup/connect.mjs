export function normalizeWorkspaceUrl(value) {
  const raw = String(value || '').trim();
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url;
  try { url = new URL(candidate); } catch { throw new Error('请输入有效的 HTTP(S) 地址'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('地址只能是远程 HTTP(S) 站点，不能带路径、参数或令牌');
  }
  if (/^(?:127\.|0\.0\.0\.0$|\[::1?\]$|\[::ffff:7f[\da-f]{2}:)|(?:^|\.)localhost\.?$/i.test(url.hostname)) {
    throw new Error('请填写电脑的局域网或公网地址');
  }
  return url.origin + '/';
}

const key = 'yuanshu.server';

export function savedWorkspace(storage) {
  try { return normalizeWorkspaceUrl(storage[key]); } catch { return ''; }
}

export function rememberWorkspace(storage, raw) {
  const url = normalizeWorkspaceUrl(raw);
  try { storage[key] = url; } catch { /* Private storage may be unavailable. */ }
  return url;
}

export function shouldReconnect(url, navigationType, online) {
  return Boolean(url) && navigationType !== 'back_forward' && online !== false;
}

const localUrl = 'http://127.0.0.1:8787/';

export function shouldWaitLocal(desktop, url, navigation) {
  return desktop && !url && navigation !== 'back_forward';
}

export async function probeLocal(signal, invoke = window.__TAURI__?.core?.invoke) {
  try {
    return !signal.aborted && await invoke('probe_local_workspace') === true;
  } catch { return false; }
}

export async function waitLocal(signal, probe = probeLocal, attempts = 15, delay = 900) {
  for (let i = 0; i < attempts && !signal.aborted; i++) {
    if (await probe(signal)) return !signal.aborted;
    if (i + 1 < attempts && !signal.aborted) await new Promise(resolve => setTimeout(resolve, delay));
  }
  return false;
}

if (typeof document !== 'undefined') {
  let storage;
  try { storage = window.localStorage; } catch { /* Manual connection still works. */ }
  const setup = document.querySelector('#setup');
  const reconnect = document.querySelector('#reconnect');
  const status = document.querySelector('#status');
  const retry = document.querySelector('#retry');
  const form = document.querySelector('#connect-form');
  const input = document.querySelector('#workspace-url');
  const error = document.querySelector('#error');
  const desktop = window.__YUANSHU_DESKTOP__ === true;
  if (!desktop) {
    document.body.classList.add('phone');
    document.querySelector('#launch').hidden = false;
    window.YuanshuBridge?.setDarkStatusIcons?.(false);
    window.YuanshuBridge?.requestInsets?.();
  }
  const localButton = document.querySelector('#local');
  localButton.hidden = !desktop;
  document.querySelector('#phone-hint').hidden = desktop;
  let timer, pending;
  let url = savedWorkspace(storage);
  input.value = url;
  function cancel() {
    clearTimeout(timer);
    pending?.abort();
  }
  function edit() {
    cancel();
    reconnect.hidden = true;
    setup.hidden = false;
    error.textContent = '';
  }
  function paused(message) {
    cancel();
    setup.hidden = true;
    reconnect.hidden = false;
    document.querySelector('#destination').textContent = url || '请确认这台电脑上的元枢服务已启动。';
    retry.textContent = url ? '重试' : '重试本机';
    retry.hidden = false;
    status.textContent = message;
  }
  async function enter() {
    if (!url && desktop) {
      paused('正在等待本机工作台…');
      retry.hidden = true;
      const { signal } = pending = new AbortController();
      const ready = await waitLocal(signal);
      if (signal.aborted) return;
      if (!ready) return paused('本机工作台尚未就绪');
    } else if (!navigator.onLine) return paused('网络已断开');
    cancel();
    if (desktop) {
      paused('正在连接工作台…');
      retry.hidden = true;
    } else setup.hidden = reconnect.hidden = true;
    // Top-level navigation also supports LAN HTTP from the HTTPS app origin.
    // Keep the local page in history for changing servers after a failed load.
    timer = setTimeout(() => paused('连接超时'), 10000);
    try { window.location.assign(url || localUrl); } catch { paused('无法打开工作台'); }
  }
  if (desktop) localButton.addEventListener('click', () => { url = ''; enter(); });
  document.querySelector('#change').addEventListener('click', () => { edit(); input.focus(); });
  retry.addEventListener('click', enter);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try { url = rememberWorkspace(storage, input.value); enter(); }
    catch (e) { error.textContent = e?.message || '地址无效'; input.focus(); }
  });
  window.addEventListener('pagehide', cancel);
  window.addEventListener('pageshow', event => {
    if (event.persisted) paused('重新连接工作台');
  });
  const navigation = performance.getEntriesByType('navigation')[0]?.type;
  if (shouldWaitLocal(desktop, url, navigation)) enter();
  else if (!url && desktop) paused('重新连接本机工作台');
  else if (!url) edit();
  else if (shouldReconnect(url, navigation, navigator.onLine)) {
    // 导航发生在 load 之前会替换历史记录，导致返回时无法换址。
    if (!desktop) window.addEventListener('load', () => {
      timer = setTimeout(enter, 0);
    }, { once: true });
    else {
      paused('正在连接工作台…');
      retry.hidden = true;
      timer = setTimeout(() => enter(), 1250);
    }
  } else paused(navigator.onLine ? '重新连接工作台' : '网络已断开');
}
