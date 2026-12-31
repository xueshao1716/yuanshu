import { win32 as path } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// 安装版的计划任务也可以启动 launcher/service.cjs。不能只凭脚本名、环境变量、
// .watchdog.lock 或端口探活推断托管方式。只读查询，不将路径或请求参数拼进命令。
const run = promisify(execFile);
const query = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
function Lookup([int]$id) { Get-CimInstance Win32_Process -Filter "ProcessId=$id" }
$svc = Get-CimInstance Win32_Service -Filter "Name='YuanShuService' AND State='Running'"
if (!$svc) { return }
$manager = Lookup $svc.ProcessId
$server = Lookup (Lookup $PID).ParentProcessId
$guard = Lookup $server.ParentProcessId
$lock = Get-NetTCPConnection -State Listen -LocalPort 48787 -LocalAddress 127.0.0.1
$http = Get-NetTCPConnection -State Listen -LocalPort 8787
if (@($http).Count -ne 1 -or @($lock).Count -ne 1) { return }
@{
  servicePid = $svc.ProcessId; state = $svc.State; hostPath = $manager.ExecutablePath
  parentPid = $guard.ProcessId; parentHostPid = $guard.ParentProcessId
  parentPath = $guard.ExecutablePath; command = $guard.CommandLine
  hostStarted = $manager.CreationDate.ToFileTimeUtc()
  parentStarted = $guard.CreationDate.ToFileTimeUtc()
  serverStarted = $server.CreationDate.ToFileTimeUtc()
  guardOwner = $lock.OwningProcess; serverOwner = $http.OwningProcess; address = $http.LocalAddress
} | ConvertTo-Json -Compress
`;

async function inspectService() {
  const shell = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const { stdout } = await run(shell, ['-NoProfile', '-NonInteractive', '-Command', query],
    { timeout: 8000, windowsHide: true, encoding: 'utf8' });
  return JSON.parse(stdout.trim());
}

const absolute = p => typeof p === 'string' && /^[a-z]:[\\/]/i.test(p);
const same = (a, b) => absolute(a) && absolute(b) && path.relative(a, b) === '';

async function ownedByService(root, runtime, inspect) {
  const { env, argv, execPath, pid, ppid } = runtime;
  if (runtime.platform !== 'win32' || !absolute(root)) return false;
  const base = path.dirname(root);
  const node = path.join(base, 'runtime', 'node', 'node.exe');
  const launcher = path.join(base, 'launcher', 'service.cjs');
  // launcher/service.cjs 固定工作区（也是守护日志目录），watchdog.cjs 传给子进程
  // YUANSHU_LAN=1、原工作区和同一对日志管道。仅允许原父进程再次按原配置拉起。
  if (!same(root, path.join(base, 'app')) || !same(runtime.cwd(), root) || !same(env.YUANSHU_APP, root)
    || !same(argv[1], path.join(root, 'server.mjs')) || !same(execPath, node)
    || !same(env.YUANSHU_RUNTIME, path.join(base, 'runtime')) || !absolute(env.YUANSHU_CWD)
    || env.YUANSHU_LAN !== '1') return false;
  const setting = key => [env['YUANSHU_' + key], env['PI_WEB_' + key]].find(v => v?.trim());
  if ((setting('PORT') || '8787') !== '8787') return false;

  const e = await inspect();
  if (e?.state !== 'Running' || !Number.isInteger(e.servicePid) || e.servicePid <= 0
    || e.parentHostPid !== e.servicePid || e.parentPid !== ppid || e.guardOwner !== ppid
    || e.serverOwner !== pid || e.address !== (setting('HOST') || '::')
    || ![e.hostStarted, e.parentStarted, e.serverStarted].every(Number.isFinite)
    || !(0 < e.hostStarted && e.hostStarted <= e.parentStarted && e.parentStarted <= e.serverStarted)
    || !same(e.hostPath, path.join(base, 'launcher', 'YuanshuServiceHost.exe'))
    || !same(e.parentPath, node)) return false;
  // YuanshuServiceHost.cs 只向包内 Node 传一个带引号的绝对路径参数。
  const args = /^(?:"([^"]+)"|(\S+))\s+"([^"]+)"$/.exec(e.command);
  return !!args && same(args[1] || args[2], node) && same(args[3], launcher);
}

export function createUpdateRestart({ root, kind, runtime = process, inspect = inspectService, onCancel = () => {}, isIdle = () => true,
  exit = code => process.exit(code), delayMs = 1500, log = () => {} } = {}) {
  const workspace = runtime.env.YUANSHU_CWD;
  async function verified() {
    try {
      if (kind === 'install' && await ownedByService(root, runtime, inspect)
        && same(workspace, runtime.env.YUANSHU_CWD) && isIdle() === true) return true;
    } catch { /* 查询失败、超时或权限不足都不能当作守护已确认。 */ }
    log('[更新] 未核实原守护或任务空闲状态，已保留当前进程，请按原启动方式手动重启。');
    return false;
  }
  return async function scheduleRestart() {
    if (!await verified()) return false;
    setTimeout(async () => {
      if (await verified()) exit(0);
      else onCancel();
    }, delayMs);
    return true;
  };
}
