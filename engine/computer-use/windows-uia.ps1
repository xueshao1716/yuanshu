# Data arrives on stdin; never evaluate model-provided code, keys or coordinates.
# 2026-12-15: adds "authorized-window screenshot + coordinate actions" on top of the
# existing UI Automation control-tree path.
#   - mode=screen: capture ONLY the authorized window's visible area (CopyFromScreen)
#     and save it as PNG to the workspace path chosen by Node.
#   - mode=act + coordinate=true: coordinates are relative to the screenshot's
#     top-left corner. Window identity, bounds, occlusion and foreground are
#     revalidated natively before any SendInput / mouse_event injection.
# Keep this file ASCII-only: Windows PowerShell 5.1 reads BOM-less .ps1 as ANSI.
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
try {
  Add-Type -AssemblyName UIAutomationClient
  Add-Type -AssemblyName UIAutomationTypes
  Add-Type -AssemblyName System.Drawing
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
namespace YuanshuDesk {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Sequential)] public struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Explicit)] public struct INPUTUNION { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
  [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public INPUTUNION u; }
  public static class Native {
    [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out RECT pvAttribute, int cbAttribute);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hWnd, uint gaFlags);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
    [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT point);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);
    [DllImport("user32.dll", SetLastError=true)] public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);
  }
  public static class Injector {
    const uint KEYEVENTF_KEYUP = 0x0002;
    const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
    const uint KEYEVENTF_UNICODE = 0x0004;
    const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
    const uint MOUSEEVENTF_LEFTUP = 0x0004;
    const uint MOUSEEVENTF_RIGHTDOWN = 0x0008;
    const uint MOUSEEVENTF_RIGHTUP = 0x0010;
    const uint MOUSEEVENTF_MIDDLEDOWN = 0x0020;
    const uint MOUSEEVENTF_MIDDLEUP = 0x0040;
    static INPUT KeyInput(ushort vk, ushort scan, uint flags) {
      INPUT i = new INPUT(); i.type = 1; i.u.ki.wVk = vk; i.u.ki.wScan = scan; i.u.ki.dwFlags = flags; return i;
    }
    static void Send(List<INPUT> list) {
      if (list.Count == 0) return;
      INPUT[] arr = list.ToArray();
      uint sent = Native.SendInput((uint)arr.Length, arr, Marshal.SizeOf(typeof(INPUT)));
      if (sent != arr.Length) throw new InvalidOperationException("SendInput failed (" + sent + "/" + arr.Length + ")");
    }
    public static void SendCombo(int[] mods, int vk, bool extended) {
      List<INPUT> list = new List<INPUT>();
      foreach (int m in mods) list.Add(KeyInput((ushort)m, 0, 0));
      uint flags = extended ? KEYEVENTF_EXTENDEDKEY : 0;
      list.Add(KeyInput((ushort)vk, 0, flags));
      list.Add(KeyInput((ushort)vk, 0, flags | KEYEVENTF_KEYUP));
      for (int i = mods.Length - 1; i >= 0; i--) list.Add(KeyInput((ushort)mods[i], 0, KEYEVENTF_KEYUP));
      Send(list);
    }
    public static void TypeText(string text) {
      foreach (char c in text) {
        if (c == '\r') continue;
        List<INPUT> list = new List<INPUT>();
        if (c == '\n') {
          list.Add(KeyInput(0x0D, 0, 0)); list.Add(KeyInput(0x0D, 0, KEYEVENTF_KEYUP));
        } else if (c == '\t') {
          list.Add(KeyInput(0x09, 0, 0)); list.Add(KeyInput(0x09, 0, KEYEVENTF_KEYUP));
        } else {
          list.Add(KeyInput(0, c, KEYEVENTF_UNICODE));
          list.Add(KeyInput(0, c, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP));
        }
        Send(list);
        Thread.Sleep(1);
      }
    }
    public static void MoveTo(int x, int y) {
      if (!Native.SetCursorPos(x, y)) throw new InvalidOperationException("SetCursorPos failed");
      Thread.Sleep(30);
    }
    public static void ClickAt(int x, int y) {
      ClickAtEx(x, y, "left", 1, 0);
    }
    public static void ClickAtEx(int x, int y, string button, int count, int holdMs) {
      if (!Native.SetCursorPos(x, y)) throw new InvalidOperationException("SetCursorPos failed");
      Thread.Sleep(40);
      string b = (button ?? "left").ToLowerInvariant();
      uint down = b == "right" ? MOUSEEVENTF_RIGHTDOWN : b == "middle" ? MOUSEEVENTF_MIDDLEDOWN : MOUSEEVENTF_LEFTDOWN;
      uint up = b == "right" ? MOUSEEVENTF_RIGHTUP : b == "middle" ? MOUSEEVENTF_MIDDLEUP : MOUSEEVENTF_LEFTUP;
      int times = count == 2 ? 2 : 1;
      for (int i = 0; i < times; i++) {
        Native.mouse_event(down, 0, 0, 0, UIntPtr.Zero);
        Thread.Sleep(holdMs > 0 ? Math.Min(holdMs, 5000) : 40);
        Native.mouse_event(up, 0, 0, 0, UIntPtr.Zero);
        if (i + 1 < times) Thread.Sleep(120);
      }
      Thread.Sleep(80);
    }
    public static void DragTo(int x1, int y1, int x2, int y2) {
      if (!Native.SetCursorPos(x1, y1)) throw new InvalidOperationException("SetCursorPos failed");
      Thread.Sleep(60);
      Native.mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, UIntPtr.Zero);
      int steps = 12;
      for (int i = 1; i <= steps; i++) {
        int x = x1 + (x2 - x1) * i / steps;
        int y = y1 + (y2 - y1) * i / steps;
        Native.SetCursorPos(x, y);
        Thread.Sleep(18);
      }
      Thread.Sleep(60);
      Native.mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, UIntPtr.Zero);
      Thread.Sleep(80);
    }
  }
}
'@
  # One coordinate system everywhere: physical pixels on the virtual desktop.
  # Prefer Per-Monitor V2 (mixed-DPI multi-monitor setups); fall back to system DPI aware.
  $dpiReady = $false
  try { $dpiReady = [YuanshuDesk.Native]::SetProcessDpiAwarenessContext([IntPtr]::new(-4)) } catch { $dpiReady = $false }
  if (-not $dpiReady) { [void][YuanshuDesk.Native]::SetProcessDPIAware() }
  $request = [Console]::In.ReadToEnd() | ConvertFrom-Json
  # The grant is desktop-scoped.  Do not maintain an application allow-list here:
  # it made ordinary desktop applications look as if no window existed.  Keep a
  # small deny-list for surfaces where UI automation could expose credentials or
  # security controls.
  # 2026-12-15: browsers (msedge/chrome/firefox/brave/opera) and terminal hosts
  # (cmd/conhost/powershell/pwsh/windowsterminal/wt) are no longer denied: the
  # user explicitly asked to operate them.  There is no capability escalation:
  # yuanshu already has first-class browser/read_url and bash tools.  Every
  # mutation still needs the session grant plus per-step confirmation;
  # page and terminal text are untrusted data.
  $blocked = @(
    'regedit', 'taskmgr',
    'credentialui', 'logonui', 'lockapp', 'securityhealthsystray', 'msmpeng',
    'systemsettings', 'control', 'controlpanel', 'winlogon', 'lsass', 'services',
    'dwm', 'sihost', 'searchhost', 'startmenuexperiencehost', 'textinputhost'
  )
  function DescribeWindow($element) {
    $current = $element.Current
    $process = Get-Process -Id $current.ProcessId -ErrorAction Stop
    $name = $process.ProcessName.ToLowerInvariant()
    if ($blocked -contains $name) { throw 'Blocked high-risk application' }
    # A process path is useful for display and diagnostics, but it is not an
    # allow-list.  Third-party desktop apps are valid targets after the user
    # grants the desktop session; every mutation still requires confirmation.
    $location = ''
    try { $location = [string]$process.Path } catch { $location = '' }
    return @{ handle = [string]$current.NativeWindowHandle; pid = $current.ProcessId; started = $process.StartTime.ToUniversalTime().ToString('o'); title = $current.Name; process = $name; executable = $location }
  }
  # Accept only the top-level document's native ValuePattern. No page text,
  # editable URL bar, iframe URL or model-provided site is a grant.
  function Get-DocumentOrigin($root, $process) {
    if ($process -notin @('msedge','chrome','brave','vivaldi','opera','firefox')) { return '' }
    try {
      $condition = [System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Document)
      $docs = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,$condition)
      $walker = [System.Windows.Automation.TreeWalker]::RawViewWalker
      $origin = ''
      foreach ($doc in $docs) {
        if ($doc.Current.IsOffscreen) { continue }
        $parent = $walker.GetParent($doc)
        while ($null -ne $parent -and $parent.Current.NativeWindowHandle -ne $root.Current.NativeWindowHandle -and $parent.Current.ControlType -ne [System.Windows.Automation.ControlType]::Document) {
          $parent = $walker.GetParent($parent)
        }
        if ($null -eq $parent -or $parent.Current.ControlType -eq [System.Windows.Automation.ControlType]::Document) { continue }
        if ($origin) { return '' }
        $v = $doc.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).Current
        if (-not $v.IsReadOnly) { return '' }
        $uri = [Uri]::new([string]$v.Value,[UriKind]::Absolute)
        if ($uri.Scheme -notin @('http','https') -or $uri.UserInfo) { return '' }
        $origin = $uri.Scheme + '://' + $uri.IdnHost
        if (-not $uri.IsDefaultPort) { $origin += ':' + $uri.Port }
      }
      return $origin
    } catch { return '' }
  }
  function Assert-Navigation($expected, $keys) {
    if (-not $expected.origin -or $keys -notin @('pageup','pagedown','ctrl+tab','ctrl+shift+tab')) { throw 'STALE_BEFORE_INPUT' }
    $focused = [System.Windows.Automation.AutomationElement]::FocusedElement
    if ($null -eq $focused -or $focused.Current.IsPassword) { throw 'STALE_BEFORE_INPUT' }
    if ($keys -in @('pageup','pagedown') -and $focused.Current.ControlType -ne [System.Windows.Automation.ControlType]::Document) { throw 'STALE_BEFORE_INPUT' }
    foreach ($vk in @(1,2,16,17,18,91,92)) {
      if ([YuanshuDesk.Native]::GetAsyncKeyState($vk) -lt 0) { throw 'STALE_BEFORE_INPUT' }
    }
  }
  function ResolveWindow($expected, [bool]$refresh = $false) {
    $root = [System.Windows.Automation.AutomationElement]::FromHandle([IntPtr]::new([long]$expected.handle))
    $actual = DescribeWindow $root
    foreach ($key in @('handle','pid','started','process','executable')) {
      if ([string]$actual[$key] -cne [string]$expected.$key) { throw 'Window identity changed; observe again' }
    }
    $actual['origin'] = Get-DocumentOrigin $root $actual.process
    if ($refresh) {
      $actual['foreground'] = ([string][YuanshuDesk.Native]::GetForegroundWindow() -eq [string]$actual.handle)
      $actual['documentFocused'] = $false
      if ($actual.origin -and $actual.foreground) {
        try {
          $focused = [System.Windows.Automation.AutomationElement]::FocusedElement
          $actual['documentFocused'] = ($null -ne $focused -and -not $focused.Current.IsPassword -and $focused.Current.ControlType -eq [System.Windows.Automation.ControlType]::Document)
        } catch {}
      }
      return $actual
    }
    if ($actual.title -cne $expected.title -or [string]$actual.origin -cne [string]$expected.origin) { throw 'STALE_BEFORE_INPUT' }
    return $root
  }
  function DescribeElement($element) {
    $c = $element.Current
    if ($c.IsPassword -or -not $c.IsEnabled -or $c.IsOffscreen) { return $null }
    $actions = @(); $value = ''; $pattern = $null
    if ($element.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$pattern)) { $actions += 'click' }
    $pattern = $null
    if ($element.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$pattern)) {
      $value = [string]$pattern.Current.Value
      if (-not $pattern.Current.IsReadOnly) { $actions += 'type' }
    }
    $pattern = $null
    if ($element.TryGetCurrentPattern([System.Windows.Automation.ScrollPattern]::Pattern, [ref]$pattern) -and $pattern.Current.VerticallyScrollable) { $actions += 'scroll' }
    # Avoid partial text replacement: an oversized field is read-only in this adapter.
    if ($value.Length -gt 4000) { $value = $value.Substring(0,4000); $actions = @($actions | Where-Object { $_ -ne 'type' }) }
    $name = [string]$c.Name
    if ($name.Length -gt 500) { $name = $name.Substring(0,500) }
    return @{ id = (($element.GetRuntimeId()) -join '.'); name = $name; type = $c.ControlType.ProgrammaticName; value = $value; actions = @($actions) }
  }
  function CollectElements($root) {
    $result = [System.Collections.Generic.List[object]]::new()
    $queue = [System.Collections.Generic.Queue[object]]::new(); $queue.Enqueue($root)
    $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
    $count = 0
    while ($queue.Count -gt 0 -and $count -lt 160) {
      $element = $queue.Dequeue(); $count++
      # Never cross into an embedded process or a password subtree.
      if ($element.Current.ProcessId -ne $root.Current.ProcessId -or $element.Current.IsPassword) { continue }
      $description = DescribeElement $element
      if ($null -ne $description) { $result.Add(@{ element = $element; description = $description }) }
      $child = $walker.GetFirstChild($element)
      while ($null -ne $child -and $queue.Count -lt 160) { $queue.Enqueue($child); $child = $walker.GetNextSibling($child) }
    }
    return $result.ToArray()
  }
  function Assert-WindowUsable($handle) {
    $hwnd = [IntPtr]::new([long]$handle)
    if (-not [YuanshuDesk.Native]::IsWindowVisible($hwnd)) { throw 'Authorized window is not visible' }
    if ([YuanshuDesk.Native]::IsIconic($hwnd)) { throw 'Authorized window is minimized; restore it on the desktop before screenshot or coordinate actions' }
  }
  function Get-VisibleBounds($handle) {
    $hwnd = [IntPtr]::new([long]$handle)
    $rect = New-Object YuanshuDesk.RECT
    $ok = $false
    try {
      $size = [System.Runtime.InteropServices.Marshal]::SizeOf([type][YuanshuDesk.RECT])
      # DWM visible frame: GetWindowRect on a maximized window includes a few
      # invisible border pixels, which would capture content outside the window.
      if ([YuanshuDesk.Native]::DwmGetWindowAttribute($hwnd, 9, [ref]$rect, $size) -eq 0) { $ok = $true }
    } catch { $ok = $false }
    if (-not $ok) {
      $rect = New-Object YuanshuDesk.RECT
      if (-not [YuanshuDesk.Native]::GetWindowRect($hwnd, [ref]$rect)) { throw 'Cannot read authorized window bounds' }
    }
    $left = [int]$rect.Left; $top = [int]$rect.Top; $right = [int]$rect.Right; $bottom = [int]$rect.Bottom
    if (($right - $left) -le 0 -or ($bottom - $top) -le 0) { throw 'Authorized window has no visible area' }
    $vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
    $x1 = [Math]::Max($left, [int]$vs.Left); $y1 = [Math]::Max($top, [int]$vs.Top)
    $x2 = [Math]::Min($right, [int]$vs.Right); $y2 = [Math]::Min($bottom, [int]$vs.Bottom)
    if (($x2 - $x1) -lt 16 -or ($y2 - $y1) -lt 16) { throw 'Authorized window is outside the visible desktop (minimized or moved off-screen)' }
    return @{ x = $x1; y = $y1; width = ($x2 - $x1); height = ($y2 - $y1); left = $left; top = $top; right = $right; bottom = $bottom }
  }
  function Get-Foreground($hwnd, [int]$watchedPid) {
    $fg = [YuanshuDesk.Native]::GetForegroundWindow()
    if ($fg -eq [IntPtr]::Zero) { return $false }
    if ($fg -eq $hwnd) { return $true }
    $root = [YuanshuDesk.Native]::GetAncestor($fg, 2)
    # Two browser windows commonly share a PID; never substitute one for the other.
    return ($root -eq $hwnd)
  }
  # 2026-12-16: full-screen Drive mode - no single target window. Before injecting
  # at a screen point / keyboard, make sure the window under the point (or the
  # foreground window) is not one of the deny-listed credential/security surfaces.
  function Assert-ProcessAllowed([uint32]$targetPid) {
    if ($targetPid -eq 0) { throw 'No target window process' }
    $proc = Get-Process -Id ([int]$targetPid) -ErrorAction Stop
    if ($blocked -contains $proc.ProcessName.ToLowerInvariant()) { throw 'Blocked high-risk application at target point' }
  }
  function Assert-PointSafe([int]$sx, [int]$sy) {
    $pt = New-Object YuanshuDesk.POINT
    $pt.X = $sx; $pt.Y = $sy
    $hwndPoint = [YuanshuDesk.Native]::WindowFromPoint($pt)
    if ($hwndPoint -eq [IntPtr]::Zero) { throw 'No target window at point' }
    $root = [YuanshuDesk.Native]::GetAncestor($hwndPoint, 2)
    if ($root -eq [IntPtr]::Zero) { $root = $hwndPoint }
    $targetPid = [uint32]0
    [void][YuanshuDesk.Native]::GetWindowThreadProcessId($root, [ref]$targetPid)
    Assert-ProcessAllowed $targetPid
  }
  function Assert-ForegroundSafe() {
    $fg = [YuanshuDesk.Native]::GetForegroundWindow()
    if ($fg -eq [IntPtr]::Zero) { throw 'No foreground window' }
    $root = [YuanshuDesk.Native]::GetAncestor($fg, 2)
    if ($root -eq [IntPtr]::Zero) { $root = $fg }
    $fgPid = [uint32]0
    [void][YuanshuDesk.Native]::GetWindowThreadProcessId($root, [ref]$fgPid)
    Assert-ProcessAllowed $fgPid
  }
  function Activate-Window($hwnd, [int]$watchedPid) {
    if (Get-Foreground $hwnd $watchedPid) { return }
    [void][YuanshuDesk.Native]::SetForegroundWindow($hwnd)
    Start-Sleep -Milliseconds 120
    if (Get-Foreground $hwnd $watchedPid) { return }
    # Background processes are often blocked by the foreground lock; attach to
    # the current foreground thread for one retry, then restore the attachment.
    $fg = [YuanshuDesk.Native]::GetForegroundWindow()
    $fgPid = [uint32]0
    $fgThread = [uint32]0
    if ($fg -ne [IntPtr]::Zero) { $fgThread = [YuanshuDesk.Native]::GetWindowThreadProcessId($fg, [ref]$fgPid) }
    $curThread = [YuanshuDesk.Native]::GetCurrentThreadId()
    if ($fgThread -ne 0 -and $curThread -ne $fgThread) {
      [void][YuanshuDesk.Native]::AttachThreadInput($curThread, $fgThread, $true)
      try {
        [void][YuanshuDesk.Native]::SetForegroundWindow($hwnd)
        [void][YuanshuDesk.Native]::BringWindowToTop($hwnd)
      } finally {
        [void][YuanshuDesk.Native]::AttachThreadInput($curThread, $fgThread, $false)
      }
      Start-Sleep -Milliseconds 150
    }
    if (-not (Get-Foreground $hwnd $watchedPid)) { throw 'Cannot bring the authorized window to the foreground; click it once on the desktop, then observe again' }
  }
  function Get-IntInRange($value, [string]$label, [int]$max) {
    if (-not ($value -is [int] -or $value -is [long] -or $value -is [int16] -or $value -is [byte])) { throw "Coordinate is not an integer: $label" }
    $n = [long]$value
    if ($n -lt 0 -or $n -ge $max) { throw "Coordinate out of screenshot range: $label=$n (allowed 0..$($max-1))" }
    return [int]$n
  }
  function Assert-PointOwned($hwnd, [int]$watchedPid, [int]$screenX, [int]$screenY, $bounds) {
    if ($screenX -lt $bounds.x -or $screenY -lt $bounds.y -or $screenX -ge ($bounds.x + $bounds.width) -or $screenY -ge ($bounds.y + $bounds.height)) {
      throw 'Coordinate is outside the authorized window visible area; observe again'
    }
    $point = New-Object YuanshuDesk.POINT
    $point.X = $screenX; $point.Y = $screenY
    $hit = [YuanshuDesk.Native]::WindowFromPoint($point)
    if ($hit -eq [IntPtr]::Zero) { throw 'No window at target coordinate (occluded or off-screen); observe again' }
    $root = [YuanshuDesk.Native]::GetAncestor($hit, 2)
    if ($root -eq $hwnd) { return }
    $hitPid = [uint32]0
    [void][YuanshuDesk.Native]::GetWindowThreadProcessId($hit, [ref]$hitPid)
    if ([int]$hitPid -ne $watchedPid) { throw 'Target coordinate is covered by another application window; bring the authorized window to the foreground and observe again' }
  }
  function Assert-BoundsUnchanged($current, $expected) {
    if ($null -eq $expected) { throw 'Missing observed window bounds; observe again' }
    foreach ($key in @('x','y','width','height')) {
      $want = $expected.$key
      if ($null -eq $want -or [long]$current[$key] -ne [long]$want) { throw 'Window position or size changed since observation; observe again' }
    }
  }
  function Convert-KeyCombo([string]$keys) {
    if ([string]::IsNullOrWhiteSpace($keys) -or $keys.Length -gt 60) { throw 'Invalid key combination' }
    $parts = @($keys.ToLowerInvariant().Split('+') | ForEach-Object { $_.Trim() })
    if ($parts.Count -lt 1 -or ($parts | Where-Object { $_ -eq '' })) { throw 'Invalid key combination format' }
    $mods = @()
    for ($i = 0; $i -lt $parts.Count - 1; $i++) {
      switch ($parts[$i]) {
        'ctrl' { $mods += 0x11 }
        'control' { $mods += 0x11 }
        'alt' { $mods += 0x12 }
        'shift' { $mods += 0x10 }
        default { throw 'Unsupported modifier (only ctrl/alt/shift; Win key is not supported)' }
      }
    }
    $key = $parts[$parts.Count - 1]
    $named = @{
      'enter'=@(0x0D,$false); 'return'=@(0x0D,$false); 'tab'=@(0x09,$false); 'esc'=@(0x1B,$false); 'escape'=@(0x1B,$false);
      'space'=@(0x20,$false); 'backspace'=@(0x08,$false); 'delete'=@(0x2E,$true); 'del'=@(0x2E,$true);
      'insert'=@(0x2D,$true); 'ins'=@(0x2D,$true); 'home'=@(0x24,$true); 'end'=@(0x23,$true);
      'pageup'=@(0x21,$true); 'pgup'=@(0x21,$true); 'pagedown'=@(0x22,$true); 'pgdn'=@(0x22,$true);
      'up'=@(0x26,$true); 'down'=@(0x28,$true); 'left'=@(0x25,$true); 'right'=@(0x27,$true)
    }
    if ($named.ContainsKey($key)) { $spec = $named[$key]; return @{ mods = @($mods); vk = [int]$spec[0]; extended = [bool]$spec[1] } }
    if ($key -match '^f([1-9]|1[0-2])$') { return @{ mods = @($mods); vk = (0x6F + [int]$Matches[1]); extended = $false } }
    if ($key -match '^[a-z0-9]$') {
      $upper = $key.ToUpperInvariant()
      return @{ mods = @($mods); vk = [int][char]($upper.Substring(0,1)); extended = $false }
    }
    throw 'Unsupported key'
  }
  function Copy-WindowToPng($bounds, [string]$outPath) {
    if ([string]::IsNullOrWhiteSpace($outPath) -or -not [System.IO.Path]::IsPathRooted($outPath)) { throw 'Invalid screenshot output path' }
    if ([System.IO.Path]::GetExtension($outPath).ToLowerInvariant() -ne '.png') { throw 'Screenshot output must be a .png file' }
    $dir = [System.IO.Path]::GetDirectoryName($outPath)
    if ($dir -and -not [System.IO.Directory]::Exists($dir)) { [void][System.IO.Directory]::CreateDirectory($dir) }
    $bmp = New-Object -TypeName System.Drawing.Bitmap -ArgumentList ([int]$bounds.width), ([int]$bounds.height), ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $graphics = [System.Drawing.Graphics]::FromImage($bmp)
      try {
        $size = New-Object System.Drawing.Size -ArgumentList ([int]$bounds.width), ([int]$bounds.height)
        $graphics.CopyFromScreen([int]$bounds.x, [int]$bounds.y, 0, 0, $size, [System.Drawing.CopyPixelOperation]::SourceCopy)
      } finally { $graphics.Dispose() }
      $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $bmp.Dispose() }
  }
  if ($request.mode -eq 'windows') {
    $desktop = [System.Windows.Automation.AutomationElement]::RootElement
    $items = $desktop.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)
    $fgHandle = [string][YuanshuDesk.Native]::GetForegroundWindow()
    $windows = @()
    foreach ($item in $items) {
      try {
        if (-not $item.Current.IsOffscreen) {
          $w = DescribeWindow $item
          # Mark the current foreground window so observe without a target can default to it.
          $w['foreground'] = ([string]$w['handle'] -eq $fgHandle)
          $windows += $w
        }
      } catch { }
    }
    @{ windows = @($windows) } | ConvertTo-Json -Depth 8 -Compress
  } elseif ($request.mode -eq 'foreground') {
    # Default observation target: the current foreground window. DescribeWindow
    # throws 'Blocked high-risk application' for deny-listed apps, so the caller
    # gets a clear error instead of silently picking some other window.
    $fg = [YuanshuDesk.Native]::GetForegroundWindow()
    if ($fg -eq [IntPtr]::Zero) { throw 'No foreground window is available' }
    $root = [System.Windows.Automation.AutomationElement]::FromHandle($fg)
    $window = DescribeWindow $root
    @{ window = $window } | ConvertTo-Json -Depth 8 -Compress
  } elseif ($request.mode -eq 'refresh') {
    $window = ResolveWindow $request.window $true
    @{ window = $window } | ConvertTo-Json -Depth 5 -Compress
  } elseif ($request.mode -eq 'bounds') {
    # 2026-12-25: Phase 4 overlay bounds (visible screen rect only; no activate or screenshot).
    $null = ResolveWindow $request.window
    Assert-WindowUsable $request.window.handle
    $bounds = Get-VisibleBounds $request.window.handle
    @{ bounds = @{ x = [int]$bounds.x; y = [int]$bounds.y; width = [int]$bounds.width; height = [int]$bounds.height } } | ConvertTo-Json -Depth 5 -Compress
  } elseif ($request.mode -eq 'screen') {
    $root = ResolveWindow $request.window
    Assert-WindowUsable $request.window.handle
    $hwnd = [IntPtr]::new([long]$request.window.handle)
    # Screenshot and coordinate actions need the authorized window visible and
    # in the foreground: otherwise CopyFromScreen captures other windows and a
    # click/key would target another window.
    Activate-Window $hwnd ([int]$request.window.pid)
    $bounds = Get-VisibleBounds $request.window.handle
    # An always-on-top window from another process can still cover the center;
    # refuse instead of silently capturing someone else's pixels.
    $centerX = [int]$bounds.x + [int]([int]$bounds.width / 2)
    $centerY = [int]$bounds.y + [int]([int]$bounds.height / 2)
    Assert-PointOwned $hwnd ([int]$request.window.pid) $centerX $centerY $bounds
    $null = ResolveWindow $request.window
    Copy-WindowToPng $bounds ([string]$request.outPath)
    $null = ResolveWindow $request.window
    $bytes = (Get-Item -LiteralPath ([string]$request.outPath)).Length
    $docFocus = $false
    try {
      $focus = [System.Windows.Automation.AutomationElement]::FocusedElement
      $docFocus = ($null -ne $focus -and -not $focus.Current.IsPassword -and $focus.Current.ControlType -eq [System.Windows.Automation.ControlType]::Document)
    } catch {}
    @{ ok = $true; mode = 'screen'; foreground = (Get-Foreground $hwnd ([int]$request.window.pid)); documentFocused = $docFocus; width = [int]$bounds.width; height = [int]$bounds.height; bytes = [long]$bytes; method = 'CopyFromScreen'; bounds = @{ x = [int]$bounds.x; y = [int]$bounds.y; width = [int]$bounds.width; height = [int]$bounds.height } } | ConvertTo-Json -Depth 6 -Compress
  } elseif ($request.mode -eq 'act' -and $request.coordinate -eq $true -and $request.fullScreen -eq $true) {
    # 2026-12-16: full-screen Drive actions (coordinates relative to the virtual
    # desktop screenshot). No window activation / ownership check; every point is
    # revalidated against the deny-list before input injection.
    $action = [string]$request.action
    $b = $request.bounds
    if ($null -eq $b) { throw 'Missing full-screen bounds; observe screen again' }
    $bx = [int]$b.x; $by = [int]$b.y; $bw = [int]$b.width; $bh = [int]$b.height
    if ($bw -le 0 -or $bh -le 0) { throw 'Invalid full-screen bounds' }
    switch ($action) {
      'click' {
        $x = Get-IntInRange $request.x 'x' $bw
        $y = Get-IntInRange $request.y 'y' $bh
        $sx = $bx + $x; $sy = $by + $y
        Assert-PointSafe $sx $sy
        $btn = if ($request.button) { ([string]$request.button).ToLowerInvariant() } else { 'left' }
        $clicks = if ($request.double -eq $true) { 2 } else { 1 }
        $hold = if ($null -ne $request.holdMs) { [int]$request.holdMs } else { 0 }
        [YuanshuDesk.Injector]::ClickAtEx($sx, $sy, $btn, $clicks, $hold)
        @{ ok = $true; action = 'click'; x = $x; y = $y; fullScreen = $true; message = 'Click dispatched. Observe again to verify; do not blindly repeat.' } | ConvertTo-Json -Compress
      }
      'move' {
        $x = Get-IntInRange $request.x 'x' $bw
        $y = Get-IntInRange $request.y 'y' $bh
        $sx = $bx + $x; $sy = $by + $y
        Assert-PointSafe $sx $sy
        [YuanshuDesk.Injector]::MoveTo($sx, $sy)
        @{ ok = $true; action = 'move'; x = $x; y = $y; fullScreen = $true; message = 'Mouse moved.' } | ConvertTo-Json -Compress
      }
      'drag' {
        $x1 = Get-IntInRange $request.x1 'x1' $bw
        $y1 = Get-IntInRange $request.y1 'y1' $bh
        $x2 = Get-IntInRange $request.x2 'x2' $bw
        $y2 = Get-IntInRange $request.y2 'y2' $bh
        $sx1 = $bx + $x1; $sy1 = $by + $y1
        $sx2 = $bx + $x2; $sy2 = $by + $y2
        Assert-PointSafe $sx1 $sy1
        Assert-PointSafe $sx2 $sy2
        [YuanshuDesk.Injector]::DragTo($sx1, $sy1, $sx2, $sy2)
        @{ ok = $true; action = 'drag'; x1 = $x1; y1 = $y1; x2 = $x2; y2 = $y2; fullScreen = $true; message = 'Drag dispatched. Observe again to verify.' } | ConvertTo-Json -Compress
      }
      'type' {
        $text = [string]$request.text
        if ($text.Length -eq 0 -or $text.Length -gt 2000) { throw 'Invalid input text' }
        if ($text -match '[\x00-\x08\x0B\x0C\x0E-\x1F]') { throw 'Input text contains control characters' }
        Assert-ForegroundSafe
        [YuanshuDesk.Injector]::TypeText($text)
        @{ ok = $true; action = 'type'; textLength = $text.Length; fullScreen = $true; message = 'Text typed. Observe again to verify.' } | ConvertTo-Json -Compress
      }
      'key' {
        $combo = Convert-KeyCombo ([string]$request.keys)
        Assert-ForegroundSafe
        [YuanshuDesk.Injector]::SendCombo([int[]]@($combo.mods), [int]$combo.vk, [bool]$combo.extended)
        @{ ok = $true; action = 'key'; keys = [string]$request.keys; fullScreen = $true; message = 'Key dispatched. Observe again to verify.' } | ConvertTo-Json -Compress
      }
      default { throw 'Unsupported coordinate action' }
    }
  } elseif ($request.mode -eq 'act' -and $request.coordinate -eq $true) {
    $action = [string]$request.action
    $root = ResolveWindow $request.window
    Assert-WindowUsable $request.window.handle
    $hwnd = [IntPtr]::new([long]$request.window.handle)
    $watchedPid = [int]$request.window.pid
    Activate-Window $hwnd $watchedPid
    $bounds = Get-VisibleBounds $request.window.handle
    Assert-BoundsUnchanged $bounds $request.bounds
    if ($action -ne 'key') { $null = ResolveWindow $request.window }
    switch ($action) {
      'click' {
        $x = Get-IntInRange $request.x 'x' ([int]$bounds.width)
        $y = Get-IntInRange $request.y 'y' ([int]$bounds.height)
        $sx = [int]$bounds.x + $x; $sy = [int]$bounds.y + $y
        Assert-PointOwned $hwnd $watchedPid $sx $sy $bounds
        $btn = if ($request.button) { ([string]$request.button).ToLowerInvariant() } else { 'left' }
        $clicks = if ($request.double -eq $true) { 2 } else { 1 }
        $hold = if ($null -ne $request.holdMs) { [int]$request.holdMs } else { 0 }
        [YuanshuDesk.Injector]::ClickAtEx($sx, $sy, $btn, $clicks, $hold)
        @{ ok = $true; action = 'click'; x = $x; y = $y; message = 'Click dispatched. Observe again to verify; do not blindly repeat.' } | ConvertTo-Json -Compress
      }
      'move' {
        $x = Get-IntInRange $request.x 'x' ([int]$bounds.width)
        $y = Get-IntInRange $request.y 'y' ([int]$bounds.height)
        $sx = [int]$bounds.x + $x; $sy = [int]$bounds.y + $y
        Assert-PointOwned $hwnd $watchedPid $sx $sy $bounds
        [YuanshuDesk.Injector]::MoveTo($sx, $sy)
        @{ ok = $true; action = 'move'; x = $x; y = $y; message = 'Mouse moved.' } | ConvertTo-Json -Compress
      }
      'drag' {
        $x1 = Get-IntInRange $request.x1 'x1' ([int]$bounds.width)
        $y1 = Get-IntInRange $request.y1 'y1' ([int]$bounds.height)
        $x2 = Get-IntInRange $request.x2 'x2' ([int]$bounds.width)
        $y2 = Get-IntInRange $request.y2 'y2' ([int]$bounds.height)
        $sx1 = [int]$bounds.x + $x1; $sy1 = [int]$bounds.y + $y1
        $sx2 = [int]$bounds.x + $x2; $sy2 = [int]$bounds.y + $y2
        Assert-PointOwned $hwnd $watchedPid $sx1 $sy1 $bounds
        Assert-PointOwned $hwnd $watchedPid $sx2 $sy2 $bounds
        [YuanshuDesk.Injector]::DragTo($sx1, $sy1, $sx2, $sy2)
        @{ ok = $true; action = 'drag'; x1 = $x1; y1 = $y1; x2 = $x2; y2 = $y2; message = 'Drag dispatched. Observe again to verify.' } | ConvertTo-Json -Compress
      }
      'type' {
        $text = [string]$request.text
        if ($text.Length -eq 0 -or $text.Length -gt 2000) { throw 'Invalid input text' }
        if ($text -match '[\x00-\x08\x0B\x0C\x0E-\x1F]') { throw 'Input text contains control characters' }
        if (-not (Get-Foreground $hwnd $watchedPid)) { throw 'Authorized window is not foreground; keyboard input could land in another window; observe again' }
        [YuanshuDesk.Injector]::TypeText($text)
        @{ ok = $true; action = 'type'; textLength = $text.Length; message = 'Text typed. Observe again to verify.' } | ConvertTo-Json -Compress
      }
      'key' {
        $combo = Convert-KeyCombo ([string]$request.keys)
        $null = ResolveWindow $request.window
        if ($request.navigation -eq $true) { Assert-Navigation $request.window ([string]$request.keys) }
        if (-not (Get-Foreground $hwnd $watchedPid)) { throw 'Authorized window is not foreground; keys could land in another window; observe again' }
        [YuanshuDesk.Injector]::SendCombo([int[]]@($combo.mods), [int]$combo.vk, [bool]$combo.extended)
        @{ ok = $true; action = 'key'; keys = [string]$request.keys; message = 'Key dispatched. Observe again to verify.' } | ConvertTo-Json -Compress
      }
      default { throw 'Unsupported coordinate action' }
    }
  } elseif ($request.mode -eq 'mark') {
    # 2026-12-16: dry-run preview - draw a crosshair on a copy of the screenshot at the
    # coordinates that would be clicked/moved/dragged. Never touches the real desktop.
    $srcPath = [string]$request.source
    $outPath = [string]$request.outPath
    if (-not (Test-Path -LiteralPath $srcPath)) { throw 'Screenshot source missing' }
    $srcImg = [System.Drawing.Image]::FromFile($srcPath)
    $bmp = $null; $g = $null
    try {
      $w = [int]$srcImg.Width; $h = [int]$srcImg.Height
      if ($w -le 0 -or $h -le 0 -or $w -gt 20000 -or $h -gt 20000) { throw 'Screenshot size invalid' }
      $bmp = [System.Drawing.Bitmap]::new($w, $h)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.DrawImage($srcImg, 0, 0, $w, $h)
      $pen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 255, 64, 64), 3)
      $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(220, 255, 64, 64))
      foreach ($pt in @($request.points)) {
        $px = [int]$pt.x; $py = [int]$pt.y
        if ($px -lt 0 -or $py -lt 0 -or $px -ge $w -or $py -ge $h) { throw 'Mark point outside screenshot' }
        $r = 16
        $g.DrawEllipse($pen, $px - $r, $py - $r, $r * 2, $r * 2)
        $g.DrawLine($pen, $px - $r - 8, $py, $px + $r + 8, $py)
        $g.DrawLine($pen, $px, $py - $r - 8, $px, $py + $r + 8)
        $g.FillEllipse($brush, $px - 3, $py - 3, 6, 6)
      }
      $g.Dispose(); $g = $null
      $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
      @{ ok = $true; mode = 'mark'; width = $w; height = $h } | ConvertTo-Json -Compress
    } finally {
      if ($g) { $g.Dispose() }
      if ($bmp) { $bmp.Dispose() }
      $srcImg.Dispose()
    }
  } elseif ($request.mode -eq 'screen-full') {
    # 2026-12-16: full-screen (Drive) observation - capture the whole virtual desktop.
    $vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
    $bounds = @{ x = [int]$vs.Left; y = [int]$vs.Top; width = [int]$vs.Width; height = [int]$vs.Height }
    if ([int]$bounds.width -lt 16 -or [int]$bounds.height -lt 16) { throw 'Virtual desktop has no visible area' }
    Copy-WindowToPng $bounds ([string]$request.outPath)
    $bytes = (Get-Item -LiteralPath ([string]$request.outPath)).Length
    @{ ok = $true; mode = 'screen-full'; width = [int]$bounds.width; height = [int]$bounds.height; bytes = [long]$bytes; method = 'CopyFromScreen'; bounds = @{ x = [int]$bounds.x; y = [int]$bounds.y; width = [int]$bounds.width; height = [int]$bounds.height } } | ConvertTo-Json -Depth 6 -Compress
  } elseif ($request.mode -eq 'observe' -or $request.mode -eq 'act') {
    $root = ResolveWindow $request.window
    $elements = @(CollectElements $root)
    if ($request.mode -eq 'observe') {
      $null = ResolveWindow $request.window
      @{ window = $request.window; elements = @($elements | ForEach-Object { $_.description }) } | ConvertTo-Json -Depth 8 -Compress
    } else {
      $match = @($elements | Where-Object { $_.description.id -ceq $request.target.id })
      if ($match.Count -ne 1) { throw 'Control disappeared; observe again' }
      $target = $match[0]; $description = $target.description
      foreach ($key in @('id','name','type','value')) { if ([string]$description[$key] -cne [string]$request.target.$key) { throw 'Control changed; observe again' } }
      if ($description.actions -notcontains $request.action) { throw 'Unsupported control action' }
      $null = ResolveWindow $request.window
      switch ($request.action) {
        'click' { $target.element.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke() }
        'type' {
          if ($null -eq $request.text -or $request.text.Length -gt 2000) { throw 'Invalid input text' }
          $target.element.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue([string]$request.text)
        }
        'scroll' {
          if ($request.direction -notin @('up','down')) { throw 'Invalid scroll direction' }
          $amount = if ($request.direction -eq 'up') { [System.Windows.Automation.ScrollAmount]::SmallDecrement } else { [System.Windows.Automation.ScrollAmount]::SmallIncrement }
          $target.element.GetCurrentPattern([System.Windows.Automation.ScrollPattern]::Pattern).Scroll([System.Windows.Automation.ScrollAmount]::NoAmount,$amount)
        }
        default { throw 'Unsupported action' }
      }
      @{ ok = $true; message = 'Action dispatched. Observe again to verify the result; do not blindly repeat.' } | ConvertTo-Json -Compress
    }
  } else { throw 'Unsupported request' }
} catch {
  @{ error = $_.Exception.Message; staleBeforeInput = ($_.Exception.Message -ceq 'STALE_BEFORE_INPUT') } | ConvertTo-Json -Compress
  exit 1
}
