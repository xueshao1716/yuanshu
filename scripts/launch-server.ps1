# scripts/launch-server.ps1 - start yuanshu as the current user from D:\pi-web (2026-12-13)
# Why: after switching to "run straight from the repo", stdout had no receiver and the
# daily service log stopped (the Windows service host used to redirect it).
#
# Encoding lesson (2026-12-13): do NOT use `*>>` here - Windows PowerShell 5.1 decodes the
# child's stdout with the console code page and writes UTF-16, which turns Chinese logs into
# garbage. Start-Process -RedirectStandardOutput copies raw bytes, so Node's UTF-8 stays UTF-8.
#
# NOTE: keep this file UTF-8 **with BOM** - Windows PowerShell 5.1 reads BOM-less UTF-8 as ANSI.

$ErrorActionPreference = 'Continue'
$repo = 'D:\pi-web'
$logDir = 'D:\pi-workspace\记忆\运行时'
$day = Get-Date -Format 'yyyy-MM-dd'
$outFile = Join-Path $logDir ("服务日志-{0}.log" -f $day)
$errFile = Join-Path $logDir ("服务日志-{0}.err.log" -f $day)

$busy = Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue
if ($busy) { exit 0 }

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$node = 'C:\Program Files\nodejs\node.exe'
Start-Process -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $repo -WindowStyle Hidden `
  -RedirectStandardOutput $outFile -RedirectStandardError $errFile