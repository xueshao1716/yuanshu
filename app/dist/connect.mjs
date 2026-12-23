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
  let timer;
  let url = savedWorkspace(storage);
  input.value = url;
  function edit() {
    clearTimeout(timer);
    reconnect.hidden = true;
    setup.hidden = false;
    error.textContent = '';
  }
  function paused(message) {
    clearTimeout(timer);
    setup.hidden = true;
    reconnect.hidden = false;
    document.querySelector('#destination').textContent = url;
    retry.hidden = false;
    status.textContent = message;
  }
  function enter() {
    if (!navigator.onLine) return paused('网络已断开');
    paused('正在连接工作台…');
    retry.hidden = true;
    // Top-level navigation also supports LAN HTTP from the HTTPS app origin.
    // Keep the local page in history for changing servers after a failed load.
    timer = setTimeout(() => paused('连接超时'), 10000);
    try { window.location.assign(url); } catch { paused('无法打开工作台'); }
  }
  document.querySelector('#change').addEventListener('click', () => { edit(); input.focus(); });
  retry.addEventListener('click', enter);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try { url = rememberWorkspace(storage, input.value); enter(); }
    catch (e) { error.textContent = e?.message || '地址无效'; input.focus(); }
  });
  window.addEventListener('pagehide', () => clearTimeout(timer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) paused('重新连接工作台');
  });
  const navigation = performance.getEntriesByType('navigation')[0]?.type;
  if (!url) edit();
  else if (shouldReconnect(url, navigation, navigator.onLine)) {
    paused('正在连接工作台…');
    retry.hidden = true;
    timer = setTimeout(enter, 1250);
  } else paused(navigator.onLine ? '重新连接工作台' : '网络已断开');
}
