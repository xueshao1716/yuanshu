# esc-watch.ps1 - double-Esc emergency stop for yuanshu computer use (2026-12-16)
# ASCII-only on purpose: Windows PowerShell 5.1 reads BOM-less files as ANSI.
# Spawned by engine/computer-use/controller.mjs only while a desktop grant is active.
# It polls the global Esc key state (does NOT hook or block input); after two Esc
# presses within WindowMs it writes the StopFile; the controller sees the file
# (250ms poll), calls stop(), revokes the grant and kills this watcher.
param(
  [Parameter(Mandatory = $true)][string]$StopFile,
  [int]$WindowMs = 1500,
  [double]$MaxMinutes = 35
)
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class YuanshuEsc {
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);
}
"@
$deadline = (Get-Date).AddMinutes($MaxMinutes)
$prevDown = $false
$firstAt = [DateTime]::MinValue
while ((Get-Date) -lt $deadline -and -not (Test-Path -LiteralPath $StopFile)) {
  try {
    $state = [YuanshuEsc]::GetAsyncKeyState(0x1B)
    $down = ($state -band 0x8000) -ne 0
    # Low bit = pressed since previous call: catches quick taps that begin and end
    # between two polls. Held key / auto-repeat does not count as a new press.
    $sinceLast = ($state -band 0x0001) -ne 0
    $newPress = ($sinceLast -or $down) -and (-not $prevDown)
  } catch {
    $down = $false
    $newPress = $false
  }
  if ($newPress) {
    $now = Get-Date
    if ($firstAt -ne [DateTime]::MinValue -and ($now - $firstAt).TotalMilliseconds -le $WindowMs) {
      try { Set-Content -LiteralPath $StopFile -Value 'double-esc' -Encoding ASCII } catch {}
      break
    }
    $firstAt = $now
  }
  $prevDown = $down
  Start-Sleep -Milliseconds 30
}
