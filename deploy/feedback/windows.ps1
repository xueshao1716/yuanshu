param(
  [ValidateSet('mail','cloud','once','watch','status','enable','disable','recover')][string]$Action='status',
  [string]$Workspace,
  [string]$ConfigDir=(Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Yuanshu\Feedback')
)
$ErrorActionPreference='Stop'
if ($env:OS -ne 'Windows_NT') { throw 'This launcher requires Windows DPAPI.' }
$mailFile=Join-Path $ConfigDir 'mail.xml'
$cloudFile=Join-Path $ConfigDir 'cloud.xml'
$recoveryFile=Join-Path $ConfigDir 'recover-workspace.txt'
if ($Action -in 'enable','disable','recover') {
  if ($Action -eq 'disable') {
    if (Test-Path -LiteralPath $recoveryFile) { Remove-Item -LiteralPath $recoveryFile }
    Write-Output 'Recovery disabled. Existing watchers are unchanged.'
    return
  }
  if (!$Workspace -or !(Test-Path -LiteralPath $Workspace -PathType Container)) { throw 'Workspace directory required' }
  $Workspace=(Resolve-Path -LiteralPath $Workspace).ProviderPath
  if ($Action -eq 'enable') {
    [void][IO.Directory]::CreateDirectory($ConfigDir)
    [IO.File]::WriteAllText($recoveryFile,$Workspace)
    Write-Output 'Recovery enabled for the server watchdog.'
    return
  }
  if (!(Test-Path -LiteralPath $recoveryFile) -or [IO.File]::ReadAllText($recoveryFile) -ne $Workspace) {
    Write-Output 'Recovery disabled for this workspace.'
    return
  }
  if (!(Test-Path -LiteralPath $mailFile) -and !(Test-Path -LiteralPath $cloudFile)) {
    Write-Output 'Feedback not configured.'
    return
  }
}
if ($Action -in 'mail','cloud') {
  if ($Action -eq 'mail') {
    $address=Read-Host 'Dedicated QQ / 163 / 126 mailbox address'
    if ($address -notmatch '^[^@\s]+@(qq|163|126)\.com$') { throw 'Unsupported mailbox' }
    $value=Read-Host 'IMAP app password' -AsSecureString
    $file=$mailFile
  } else {
    $address=Read-Host 'Worker HTTPS origin'
    if ($address -notmatch '^https://[a-zA-Z0-9.-]+/?$') { throw 'Invalid Worker origin' }
    $value=Read-Host 'Worker SYNC_TOKEN' -AsSecureString
    if ($value.Length -lt 32) { throw 'Token too short' }
    $file=$cloudFile
  }
  if (!$value.Length) { throw 'Secret required' }
  [void][IO.Directory]::CreateDirectory($ConfigDir)
  $credential=[pscredential]::new($address,$value)
  $credential | Export-Clixml -LiteralPath $file
  Write-Output 'Saved for this Windows user. No external connection made.'
  return
}
if ($Action -eq 'status') {
  [pscustomobject]@{MailConfigured=(Test-Path -LiteralPath $mailFile); CloudConfigured=(Test-Path -LiteralPath $cloudFile); RecoveryEnabled=((Test-Path -LiteralPath $recoveryFile) -and [IO.File]::ReadAllText($recoveryFile) -eq $Workspace)}
  if ($Workspace) {
    $statusFile=Join-Path $Workspace 'feedback\sync-status.json'
    if (Test-Path -LiteralPath $statusFile) {
      $state=Get-Content -LiteralPath $statusFile -Raw | ConvertFrom-Json
      foreach ($channel in 'mail','cloud') {
        $entry=$state.$channel
        if ($entry) {
          $stamp=[DateTimeOffset]::FromUnixTimeMilliseconds($entry.at).ToLocalTime()
          Write-Output ("{0} {1} ok={2} count={3} stale={4}" -f $channel,$stamp,$entry.ok,$entry.count,(([DateTimeOffset]::Now-$stamp).TotalMinutes -gt 15))
        }
      }
    } else { Write-Output 'No sync result yet.' }
  }
  return
}
if (!$Workspace -or !(Test-Path -LiteralPath $Workspace -PathType Container)) { throw 'Workspace directory required' }
$Workspace=(Resolve-Path -LiteralPath $Workspace).ProviderPath
$feedbackDir=Join-Path $Workspace 'feedback'
[void][IO.Directory]::CreateDirectory($feedbackDir)
$pidFile=Join-Path $feedbackDir 'watch.pid'
try {
  $lock=[IO.File]::Open((Join-Path $feedbackDir 'watch.lock'),'OpenOrCreate','ReadWrite','None')
} catch [IO.IOException] {
  if (($_.Exception.HResult -band 65535) -ne 32) { throw }
  Write-Output 'Feedback already running.'
  return
}
try {
if (Test-Path -LiteralPath $pidFile) {
  $watchId=[IO.File]::ReadAllText($pidFile).Trim()
  if ($watchId -match '^\d+$' -and ((Get-Process -Id $watchId -ErrorAction SilentlyContinue).ProcessName -eq 'node')) {
    Write-Output 'Feedback already running.'
    return
  }
}
# Also recognize watchers launched before watch.pid was introduced.
$other=Get-CimInstance Win32_Process -Filter "Name='powershell.exe' OR Name='pwsh.exe'" |
  Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match ([regex]::Escape($PSCommandPath)+'"?\s+watch\s+-Workspace\s+"?'+[regex]::Escape($Workspace)+'"?(?:\s|$)') }
if ($other) { Write-Output 'Feedback already running.'; return }
if ($Action -eq 'recover') {
  $params='-NoProfile -NonInteractive -WindowStyle Hidden -File "{0}" watch -Workspace "{1}" -ConfigDir "{2}"' -f $PSCommandPath,$Workspace,$ConfigDir
  Start-Process -FilePath 'powershell.exe' -ArgumentList $params -WindowStyle Hidden
  Write-Output 'Requested feedback recovery.'
  return
}
$start=[Diagnostics.ProcessStartInfo]::new()
$start.FileName=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$start.WorkingDirectory=$PSScriptRoot
$start.UseShellExecute=$false
$start.Arguments=if ($Action -eq 'watch') { 'sync.mjs --watch' } else { 'sync.mjs' }
$vars=$start.EnvironmentVariables
foreach ($key in @($vars.Keys)) {
  if ($key -like 'YUANSHU_FEEDBACK_*') { $vars.Remove($key) }
}
$vars['YUANSHU_CWD']=(Resolve-Path -LiteralPath $Workspace).ProviderPath
if (Test-Path -LiteralPath $mailFile) {
  $mail=Import-Clixml -LiteralPath $mailFile
  $vars['YUANSHU_FEEDBACK_MAIL_USER']=$mail.UserName
  $vars['YUANSHU_FEEDBACK_MAIL_PASS']=$mail.GetNetworkCredential().Password
}
if (Test-Path -LiteralPath $cloudFile) {
  $cloud=Import-Clixml -LiteralPath $cloudFile
  $vars['YUANSHU_FEEDBACK_CLOUD_URL']=$cloud.UserName
  $vars['YUANSHU_FEEDBACK_SYNC_TOKEN']=$cloud.GetNetworkCredential().Password
}
$child=[Diagnostics.Process]::Start($start)
try {
  [IO.File]::WriteAllText($pidFile,[string]$child.Id)
  $child.WaitForExit()
  $result=$child.ExitCode
  Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
}
finally { $child.Dispose() }
if ($result -ne 0) { throw 'Feedback sync failed' }
} finally { $lock.Dispose() }
