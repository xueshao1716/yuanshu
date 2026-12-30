# scripts/watchdog-server.ps1 - watchdog this Yuanshu installation
# Run every minute by scheduled task yuanshu-server-watchdog.
# If port 8787 is not listening and we have not tried starting within the last 5 minutes,
# call launch-server.ps1. launch-server.ps1 itself exits if the port is busy.
# ASCII-only on purpose: Windows PowerShell 5.1 reads BOM-less files as ANSI.
$ErrorActionPreference = 'SilentlyContinue'
$repo = Split-Path -Parent $PSScriptRoot
$port = 8787
$logDir = 'D:\pi-workspace\记忆\运行时'
$stateFile = Join-Path $logDir '服务自动重启.json'
$logFile = Join-Path $logDir '服务自动重启.jsonl'

# The optional feedback watcher must also recover when the web server is healthy.
$recovery = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Yuanshu\Feedback\recover-workspace.txt'
if (Test-Path -LiteralPath $recovery) {
  try { & (Join-Path $repo 'deploy\feedback\windows.ps1') recover -Workspace 'D:\pi-workspace' | Out-Null }
  catch { Write-Warning 'Feedback recovery unavailable.' }
}
$busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($busy) { exit 0 }

$now = Get-Date
$last = $null
try {
  if (Test-Path -LiteralPath $stateFile) {
    $state = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
    if ($state.lastStart) { $last = [datetime]::Parse($state.lastStart) }
  }
} catch { $last = $null }
# Startup can take dozens of seconds; do not spawn a second server while the first is booting.
if ($last -and ($now - $last).TotalSeconds -lt 300) { exit 0 }

try {
  New-Item -ItemType Directory -Force -Path $logDir | Out-Null
  $state = @{ lastStart = $now.ToString('o'); reason = 'port 8787 not listening'; at = $now.ToString('o') } | ConvertTo-Json -Compress
  Set-Content -LiteralPath $stateFile -Value $state -Encoding UTF8
  $line = @{ at = $now.ToString('o'); event = 'restart'; reason = 'port 8787 not listening' } | ConvertTo-Json -Compress
  Add-Content -LiteralPath $logFile -Value $line -Encoding UTF8
} catch {}
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repo 'scripts\launch-server.ps1')
exit 0
