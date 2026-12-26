// Scope comes exclusively from the native adapter, never tool arguments or page labels.
export const isBrowser = w => /^(msedge|chrome|brave|vivaldi|opera|firefox)(\.exe)?$/i.test(w?.process || '');
export function windowKey(w) {
  return JSON.stringify([w.process, w.handle, w.pid, w.started, w.executable]);
}
function siteKey(w) {
  if (!w.executable || !w.started || !w.pid || !w.handle || !isBrowser(w)) return null;
  try {
    const url = new URL(w.origin);
    return /^https?:$/.test(url.protocol) && url.origin === w.origin ? JSON.stringify([windowKey(w),url.origin]) : null;
  } catch { return null; }
}
export async function approveSite(current, w, ask) {
  if (!isBrowser(w) || w.fullScreen) return;
  const key = siteKey(w);
  if (key && current.sites.has(key)) return;
  const reason = key
    ? '允许本次会话在此窗口访问 ' + w.origin + '？同站翻页不会重复请求网站权限，换站或换窗口需另行授权。'
    : '无法核实当前网站，仅允许读取这一次窗口内容？本次不启用连续导航。';
  await ask(reason);
  if (key) current.sites.add(key);
}
export function isNavigation(current, w, action) {
  if (!current.navigation || w.fullScreen || !current.sites.has(siteKey(w))) return false;
  if (action.action !== 'key' || !w.foreground) return false;
  if (['pageup','pagedown'].includes(action.keys)) return w.documentFocused === true;
  return ['ctrl+tab','ctrl+shift+tab'].includes(action.keys);
}
export function stepDeadline(current, seen, now, timeout) {
  const expiresAt = Math.min(now + timeout, current.expiresAt, seen.expiresAt);
  if (expiresAt <= now) throw new Error('观察已过期，请重新观察');
  return {expiresAt, timeout:expiresAt-now};
}
