import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const source = fs.readFileSync(new URL('../../app/src-tauri/src/ensure-service.ps1', import.meta.url), 'utf8');
const windows = process.platform === 'win32';
const psHome = windows ? path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0') : '';
function run(mocks, { timeout = false } = {}) {
  // Run the real helper, substituting only OS/network boundaries. Never touch real tasks.
  const script = `function Get-Service { $null }
    function Start-Service { throw 'unexpected service start' }
    ${mocks}
    $helperTime = [Diagnostics.Stopwatch]::StartNew()
    ${timeout ? source.replaceAll('AddSeconds(45)', 'AddSeconds(0)') : source}
    if ($helperTime.ElapsedMilliseconds -ge 15000) { throw 'helper exceeded 15 seconds' }`;
  return execFileSync(path.join(psHome, 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
    // Match the native launcher's closed stdin and 60s process deadline.
    // Only built-in modules are needed, not the runner's installed tooling.
    { encoding: 'utf8', timeout: 60000, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PSModulePath: path.join(psHome, 'Modules') } }).trim();
}
// Initialize the real Windows JSON cmdlet outside the 15s helper budget.
// The helper still parses every mocked response itself, including string "true".
const jsonReady = `$ErrorActionPreference = 'Stop'
    $null = '{}' | ConvertFrom-Json`;
const noNetwork = 'function Invoke-WebRequest { throw "offline" }';
const readyTask = 'function Get-ScheduledTask { [pscustomobject]@{State="Ready"} }';
test('native helper enters healthy service without touching scheduled tasks', { skip: !windows }, () => {
  assert.equal(run(`${jsonReady}
    function Invoke-WebRequest { [pscustomobject]@{StatusCode=200;Content='{"ok":true}'} }
    function Get-ScheduledTask { throw 'must not read task' }
    function Start-ScheduledTask { throw 'must not start task' }`), 'READY');
});
test('native helper rejects string truthiness in health JSON', { skip: !windows }, () => {
  assert.equal(run(`${jsonReady}
    function Invoke-WebRequest { [pscustomobject]@{StatusCode=200;Content='{"ok":"true"}'} }
    function Get-ScheduledTask { throw 'missing' }`), 'TASK_UNAVAILABLE');
});
test('native helper distinguishes unavailable, disabled, denied, and timeout', { skip: !windows }, () => {
  assert.equal(run(`${noNetwork}\nfunction Get-ScheduledTask { throw 'missing' }`), 'TASK_UNAVAILABLE');
  assert.equal(run(`${noNetwork}\nfunction Get-ScheduledTask { [pscustomobject]@{State='Disabled'} }\nfunction Enable-ScheduledTask { throw 'denied' }`), 'TASK_DISABLED');
  assert.equal(run(`${noNetwork}\n${readyTask}\nfunction Start-ScheduledTask { throw 'denied' }`), 'TASK_START_DENIED');
  assert.equal(run(`${noNetwork}\n${readyTask}\nfunction Start-ScheduledTask { }`, { timeout: true }), 'HEALTH_TIMEOUT');
});
test('native helper waits for readiness after starting exactly the fixed task', { skip: !windows }, () => {
  assert.equal(run(`${jsonReady}
    $script:started=$false
    function Invoke-WebRequest { if (-not $script:started) { throw 'offline' }; [pscustomobject]@{StatusCode=200;Content='{"ok":true}'} }
    ${readyTask}
    function Start-ScheduledTask { param($TaskName) if ($TaskName -ne 'yuanshu-watchdog') { throw 'wrong task' }; $script:started=$true }`), 'READY');
});

test('native helper re-enables its own disabled task, then starts it and waits for readiness', { skip: !windows }, () => {
  assert.equal(run(`${jsonReady}
    $script:enabled=$false; $script:started=$false
    function Invoke-WebRequest { if (-not $script:started) { throw 'offline' }; [pscustomobject]@{StatusCode=200;Content='{"ok":true}'} }
    function Get-ScheduledTask { [pscustomobject]@{State='Disabled'} }
    function Enable-ScheduledTask { param($TaskName) if ($TaskName -ne 'yuanshu-watchdog') { throw 'wrong task' }; $script:enabled=$true }
    function Start-ScheduledTask { param($TaskName) if (-not $script:enabled -or $TaskName -ne 'yuanshu-watchdog') { throw 'not enabled' }; $script:started=$true }`), 'READY');
});
