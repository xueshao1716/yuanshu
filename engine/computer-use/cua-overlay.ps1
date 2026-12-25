param([int]$DurationMs = 900)

# cua-overlay.ps1 - Phase 4 visual feedback: highlighted target window + virtual pointer (2026-12-25)
# Spawned asynchronously by overlay.mjs after observe/actions; transparent, click-through, no focus, auto fade-out.
# stdin: { bounds:{x,y,width,height}, points:[[x,y],...], action, mode, title, durationMs }
$ErrorActionPreference = 'Stop'
try {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;
public static class CuaOverlayNative {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll", SetLastError=true)] public static extern bool SetProcessDpiAwarenessContext(IntPtr value);
}
public class CuaOverlayForm : Form {
  public CuaOverlayForm() {
    this.DoubleBuffered = true;
    this.SetStyle(ControlStyles.OptimizedDoubleBuffer | ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint, true);
    this.UpdateStyles();
  }
  protected override bool ShowWithoutActivation { get { return true; } }
  protected override CreateParams CreateParams {
    get {
      CreateParams cp = base.CreateParams;
      // layered + transparent(click-through) + noactivate + toolwindow
      cp.ExStyle |= 0x80000 | 0x20 | 0x08000000 | 0x80;
      return cp;
    }
  }
}
'@ -ReferencedAssemblies System.Windows.Forms, System.Drawing
} catch { exit 0 }
try { [void][CuaOverlayNative]::SetProcessDpiAwarenessContext([IntPtr]::new(-4)) } catch { try { [void][CuaOverlayNative]::SetProcessDPIAware() } catch {} }

$req = $null
try { $req = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch { exit 0 }
if ($null -eq $req -or $null -eq $req.bounds) { exit 0 }
$b = $req.bounds
$bx = [int]$b.x; $by = [int]$b.y; $bw = [int]$b.width; $bh = [int]$b.height
if ($bw -le 0 -or $bh -le 0) { exit 0 }
$points = @()
if ($req.points) { foreach ($p in @($req.points)) { $points += ,@([int]$p[0], [int]$p[1]) } }
$duration = [Math]::Min(3000, [Math]::Max(300, [int]$req.durationMs))

# Cover only target window + pointer range + label (avoid full-screen transparent window).
$pad = 14
$minX = $bx - $pad; $minY = $by - $pad; $maxX = $bx + $bw + $pad; $maxY = $by + $bh + $pad
foreach ($pt in $points) {
  $minX = [Math]::Min($minX, $pt[0] - 30); $minY = [Math]::Min($minY, $pt[1] - 30)
  $maxX = [Math]::Max($maxX, $pt[0] + 30); $maxY = [Math]::Max($maxY, $pt[1] + 30)
}
$form = $null
try {
  $form = New-Object CuaOverlayForm
  $form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
  $form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
  $form.ShowInTaskbar = $false
  $form.TopMost = $true
  $form.BackColor = [System.Drawing.Color]::Magenta
  $form.TransparencyKey = [System.Drawing.Color]::Magenta
  $form.Location = New-Object System.Drawing.Point($minX, $minY)
  $form.Size = New-Object System.Drawing.Size(($maxX - $minX), ($maxY - $minY))
  $form.Opacity = 0.0
  $form.Tag = @{ bx=$bx; by=$by; bw=$bw; bh=$bh; points=$points; title=[string]$req.title; action=[string]$req.action; mode=[string]$req.mode; ox=$minX; oy=$minY }

  $form.Add_Paint({
    param($sender, $e)
    try {
      $g = $e.Graphics
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
      $tag = $sender.Tag
      $localX = [single]($tag.bx - $tag.ox); $localY = [single]($tag.by - $tag.oy)
      $w = [single]$tag.bw; $h = [single]$tag.bh
      $r = 10.0
      $path = New-Object System.Drawing.Drawing2D.GraphicsPath
      $path.AddArc($localX, $localY, $r * 2, $r * 2, 180, 90)
      $path.AddArc($localX + $w - $r * 2, $localY, $r * 2, $r * 2, 270, 90)
      $path.AddArc($localX + $w - $r * 2, $localY + $h - $r * 2, $r * 2, $r * 2, 0, 90)
      $path.AddArc($localX, $localY + $h - $r * 2, $r * 2, $r * 2, 90, 90)
      $path.CloseFigure()
      # glow + cobalt border
      $glowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(70, 47, 128, 255), 12)
      $glowPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
      $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(245, 47, 128, 255), 4)
      $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
      $g.DrawPath($glowPen, $path)
      $g.DrawPath($pen, $path)
      $glowPen.Dispose(); $pen.Dispose(); $path.Dispose()

      # label (top-left)
      $label = 'Yuanshu - Auto Desktop'
      if ($tag.action -and $tag.action -ne 'observe') { $label += ' - ' + $tag.action }
      elseif ($tag.mode -eq 'screen') { $label += ' - screenshot' }
      else { $label += ' - observe' }
      $font = New-Object System.Drawing.Font('Microsoft YaHei UI', 9, [System.Drawing.FontStyle]::Regular)
      $textSize = $g.MeasureString($label, $font)
      $lx = [single]$localX; $ly = [single]([Math]::Max(0, $localY - 28))
      $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(205, 16, 22, 32))
      $g.FillRectangle($bgBrush, $lx, $ly, $textSize.Width + 14, $textSize.Height + 4)
      $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 235, 242, 255))
      $g.DrawString($label, $font, $textBrush, $lx + 7, $ly + 1)
      $bgBrush.Dispose(); $textBrush.Dispose(); $font.Dispose()

      # virtual pointer: ring + crosshair at action points
      $i = 0
      foreach ($pt in $tag.points) {
        $px = [single]($pt[0] - $tag.ox); $py = [single]($pt[1] - $tag.oy)
        $ring = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(240, 255, 255, 255), 3)
        $g.DrawEllipse($ring, $px - 15, $py - 15, 30, 30)
        $ring2 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 47, 128, 255), 2)
        $g.DrawEllipse($ring2, $px - 19, $py - 19, 38, 38)
        $fill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(190, 47, 128, 255))
        $g.FillEllipse($fill, $px - 4, $py - 4, 8, 8)
        $g.DrawLine($ring2, $px - 24, $py, $px - 8, $py); $g.DrawLine($ring2, $px + 8, $py, $px + 24, $py)
        $g.DrawLine($ring2, $px, $py - 24, $px, $py - 8); $g.DrawLine($ring2, $px, $py + 8, $px, $py + 24)
        $ring.Dispose(); $ring2.Dispose(); $fill.Dispose()
        $i++
      }
    } catch {}
  })

  $timer = New-Object System.Windows.Forms.Timer
  $timer.Interval = 30
  $state = @{ age = 0 }
  $timer.Add_Tick({
    try {
      $state.age += 30
      if ($state.age -lt 100) {
        $form.Opacity = [Math]::Min(1.0, $state.age / 100.0)
        $form.Invalidate()
      } elseif ($state.age -le $duration) {
        $form.Opacity = 1.0
      } else {
        $fade = ($state.age - $duration) / 220.0
        if ($fade -ge 1.0) { $timer.Stop(); $form.Close(); return }
        $form.Opacity = [Math]::Max(0.0, 1.0 - $fade)
      }
    } catch { try { $timer.Stop(); $form.Close() } catch {} }
  })
  $timer.Start()
  [System.Windows.Forms.Application]::Run($form)
} catch { exit 0 } finally { try { if ($form) { $form.Dispose() } } catch {} }
exit 0
