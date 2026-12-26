import fs from 'node:fs';
import { hashArgs } from './run-effects.mjs';

export const packages = {
  'win-shell': { label: 'Windows 轻量壳', ext: '.exe', arch: 'x64', checks: ['nsis', 'desktop'] },
  'win-full': { label: 'Windows 离线完整版', ext: '.exe', arch: 'x64', checks: ['nsis', 'offlineManifest', 'runtime'] },
  linux: { label: 'Linux 离线版', ext: '.run', arch: 'x64', checks: ['selfExtract', 'offlineManifest', 'runtime'] },
  android: { label: '安卓', ext: '.apk', arch: 'arm64-v8a',
    checks: ['identity', 'signature', 'phoneControl', 'update', 'workbench', 'updateDownload', 'autoUpdate', 'releaseApi'] },
};
export const deviceChecks = ['upgradeInPlace', 'denyNotification', 'foreground', 'login', 'defaultOff11',
  'cancelConsent', 'calculator', 'stop', 'revoke', 'updateMenu', 'offline', 'sameVersion', 'newVersion',
  'cancelInstall', 'rejectSigner', 'rejectSwap'];
export const baseline = hashArgs({ revision: 1, packages, deviceChecks });

export function sourceVersion() {
  try {
    const { version } = JSON.parse(fs.readFileSync(new URL('../version.json', import.meta.url), 'utf8'));
    if (/^\d+\.\d+\.\d+$/.test(version)) return version;
  } catch {}
  return null;
}

export function clientContract(message) {
  const text = String(message || '').replace(/“[^”]*”|「[^」]*」|"[^"]*"|\x60[^\x60]*\x60/g, '').replace(/\s+/g, '');
  if (!/(?:打包|重打|重新构建)/.test(text)
    || /(?:如何|怎么|怎样|为什么|是否|能否|可否|请问|[?？]|吗[。！!]*$|(?:不要|别|不用|无需|禁止|暂停|不必|不准)[^，。；]{0,16}(?:打包|重打|构建)|(?:只|仅)[^，。；]{0,12}(?:计划|思路|方案|解释)|^(?:昨天|上次|之前|刚才)|^\/)/.test(text)) return null;
  const clauses = text.split(/[，。；,;]/);
  const request = /^(?:那就|现在|麻烦|请|你|帮我|给我|为我|先|再|只|仅|直接|开始|继续|重新|一下|就|然后)*(?:打包|重打|重新构建|把.{1,60}(?:打包|重打|构建))/;
  const clause = clauses.filter(s => request.test(s)).join('，');
  // A mention in a report, hypothetical or planning request is not build authority.
  if (!clause || /(?:失败了|打包过|已打包|打包教程|打包流程|方案|计划|思路|出问题|手机壳|什么意思)/.test(clause)
      || /(?:别|不要|不用|暂缓|先不)(?:实际)?(?:执行|动手|操作|构建|打包)/.test(text)
      || /^(?:如果|假如|假设|要是|比如|举例)/.test(text)) return null;
  const all = /(?:四|4)(?:大|个|种|款)?(?:客户端|端|安装包)|全部客户端/.test(clause);
  const win = /windows|win版|win端|桌面端|电脑版/i.test(clause);
  const clients = all ? Object.keys(packages) : [
    /轻量|轻版/.test(clause) && 'win-shell',
    (/完整版|全量版/.test(clause) || /win(?:dows)?(?:版|端)?离线/i.test(clause)) && 'win-full',
    /linux/i.test(clause) && 'linux',
    /安卓|android|手机(?:端|版|客户端)?|apk/i.test(clause) && 'android',
  ].filter(Boolean);
  if (!clients.length && !win) return null;
  const version = sourceVersion();
  let block = null;
  const targets = [clause, ...clauses.filter(s => /^(?:目标)?版本|^v?\d+\./i.test(s))].join('，');
  if (!version || targets.match(/\d+\.\d+(?:\.\d+)?/g)?.some(v => v !== version)) block = '目标版本与源码不一致，请确认版本。';
  if (/iOS|macOS|苹果|鸿蒙|不要|排除|除了/i.test(clause)) block = '包含未知或排除的目标，请明确要打包的平台。';
  if (!all && win && !clients.some(id => id.startsWith('win-'))) block = '请明确 Windows 轻量壳或离线完整版。';
  const device = clients.includes('android') && /闪退|真机|可用|验证|实测|手机控制|操作手机|检查更新|正式发布/.test(text);
  return { kind: 'client-packages', clients, version, baseline, device, block };
}
