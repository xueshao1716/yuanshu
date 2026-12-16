# live-capture.ps1 - persistent screen preview capture (2026-12-16)
# ASCII-only: Windows PowerShell 5.1 reads BOM-less files as ANSI.
# Spawned by engine/computer-use/live.mjs while a desktop grant is active (after the
# model observes a window in screen mode, or full-screen mode with -FullScreen).
# Loops until StopFile appears / MaxMinutes. Writes latest.png (full quality, reused
# by observe when fresh), latest.jpg (for the chat live preview) and meta.json atomically.
param(
  [Parameter(Mandatory = $true)][string]$OutDir,
  [Parameter(Mandatory = $true)][string]$StopFile,
  [string]$Handle = "",
  [int]$TargetPid = 0,
  [switch]$FullScreen,
  [int]$IntervalMs = 800,
  [double]$MaxMinutes = 35
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class YuanshuLive {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out RECT pvAttribute, int cbAttribute);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int maxCount);
}
"@
[void][YuanshuLive]::SetProcessDPIAware()
try { New-Item -ItemType Directory -Force -Path $OutDir | Out-Null } catch {}
$latestPng = Join-Path $OutDir 'latest.png'
$latestJpg = Join-Path $OutDir 'latest.jpg'
$metaPath = Join-Path $OutDir 'meta.json'
$deadline = (Get-Date).AddMinutes($MaxMinutes)
$vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
$hwnd = [IntPtr]::Zero
if (-not $FullScreen) {
  $handleNum = 0
  if (-not [long]::TryParse($Handle, [ref]$handleNum)) { exit 1 }
  $hwnd = [IntPtr]::new($handleNum)
}
while ((Get-Date) -lt $deadline -and -not (Test-Path -LiteralPath $StopFile)) {
  try {
    if ($FullScreen) {
      $x = [int]$vs.Left; $y = [int]$vs.Top; $w = [int]$vs.Width; $h = [int]$vs.Height
      $metaHandle = 'screen'; $metaPid = 0; $fg = $true; $titleText = 'Full screen (virtual desktop)'
    } else {
      if (-not [YuanshuLive]::IsWindowVisible($hwnd) -or [YuanshuLive]::IsIconic($hwnd)) { Start-Sleep -Milliseconds $IntervalMs; continue }
      $pidNow = [uint32]0
      [void][YuanshuLive]::GetWindowThreadProcessId($hwnd, [ref]$pidNow)
      if ($TargetPid -gt 0 -and [int]$pidNow -ne $TargetPid) { break }
      $r = New-Object YuanshuLive+RECT
      $ok = $false
      try {
        $size = [System.Runtime.InteropServices.Marshal]::SizeOf([type][YuanshuLive+RECT])
        if ([YuanshuLive]::DwmGetWindowAttribute($hwnd, 9, [ref]$r, $size) -eq 0) { $ok = $true }
      } catch { $ok = $false }
      if (-not $ok -or $r.Right -le $r.Left -or $r.Bottom -le $r.Top) {
        $r = New-Object YuanshuLive+RECT
        if (-not [YuanshuLive]::GetWindowRect($hwnd, [ref]$r)) { Start-Sleep -Milliseconds $IntervalMs; continue }
      }
      $x = [Math]::Max([int]$r.Left, [int]$vs.Left)
      $y = [Math]::Max([int]$r.Top, [int]$vs.Top)
      $x2 = [Math]::Min([int]$r.Right, [int]$vs.Right)
      $y2 = [Math]::Min([int]$r.Bottom, [int]$vs.Bottom)
      $w = [int]($x2 - $x); $h = [int]($y2 - $y)
      $metaHandle = $Handle; $metaPid = [int]$pidNow
      $fg = ([YuanshuLive]::GetForegroundWindow() -eq $hwnd)
      $sb = New-Object System.Text.StringBuilder 256
      try { [void][YuanshuLive]::GetWindowText($hwnd, $sb, 256) } catch { }
      $titleText = $sb.ToString()
    }
    if ($w -lt 16 -or $h -lt 16) { Start-Sleep -Milliseconds $IntervalMs; continue }
    $bmp = [System.Drawing.Bitmap]::new($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try { $g.CopyFromScreen($x, $y, 0, 0, [System.Drawing.Size]::new($w, $h)) } finally { $g.Dispose() }
    $tmpPng = $latestPng + '.tmp'; $tmpJpg = $latestJpg + '.tmp'
    try {
      $bmp.Save($tmpPng, [System.Drawing.Imaging.ImageFormat]::Png)
      $bmp.Save($tmpJpg, [System.Drawing.Imaging.ImageFormat]::Jpeg)
      Move-Item -LiteralPath $tmpPng -Destination $latestPng -Force
      Move-Item -LiteralPath $tmpJpg -Destination $latestJpg -Force
    } finally { $bmp.Dispose() }
    $meta = @{ at = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); handle = $metaHandle; pid = $metaPid; foreground = $fg; width = $w; height = $h; bounds = @{ x = [int]$x; y = [int]$y; width = $w; height = $h }; title = $titleText; fullScreen = [bool]$FullScreen }
    $tmpMeta = $metaPath + '.tmp'
    [System.IO.File]::WriteAllText($tmpMeta, ($meta | ConvertTo-Json -Depth 5 -Compress))
    Move-Item -LiteralPath $tmpMeta -Destination $metaPath -Force
  } catch { }
  Start-Sleep -Milliseconds $IntervalMs
}
