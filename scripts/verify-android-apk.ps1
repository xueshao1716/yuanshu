param(
  [Parameter(Mandatory=$true)][string]$Apk,
  [Parameter(Mandatory=$true)][string]$Version,
  [switch]$Unsigned,
  [string]$ExpectedSigner=$env:YUANSHU_APK_SIGNER_SHA256
)
$ErrorActionPreference='Stop'
$apkPath=(Resolve-Path -LiteralPath $Apk).Path
$sdk=if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { 'C:\Android\Sdk' }
$toolsDir=Get-ChildItem "$sdk/build-tools" -Directory | Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' } | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
$tools=$toolsDir.FullName
$badge=(& "$tools/aapt2.exe" dump badging $apkPath) -join "\n"
if ($LASTEXITCODE -ne 0) { throw 'Invalid APK' }
$parts=$Version.Split('.')
$code=1000000*[int]$parts[0]+1000*[int]$parts[1]+[int]$parts[2]
if (!$badge.Contains("package: name='com.yuanshu.app' versionCode='$code' versionName='$Version'")) { throw 'Wrong app identity or version' }
$manifest=(& "$tools/aapt2.exe" dump xmltree $apkPath --file AndroidManifest.xml) -join "\n"
if ($LASTEXITCODE -ne 0) { throw 'Missing AndroidManifest' }
$missing=@()
foreach($item in @('YuanshuAccess','YuanshuNotifs','ConfirmActivity','AssistActivity','AssistWidgetProvider','YuanshuWidgetProvider','PushService','SET_ALARM','FOREGROUND_SERVICE_SPECIAL_USE','REQUEST_INSTALL_PACKAGES','BIND_ACCESSIBILITY_SERVICE','BIND_NOTIFICATION_LISTENER_SERVICE','FileProvider')) {
  if (!$manifest.Contains($item)) { $missing+=$item }
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($apkPath)
try {
  if (!$zip.GetEntry('lib/arm64-v8a/libyuanshu_lib.so')) { throw 'Missing arm64 native library' }
  $required=@('TauriActivity','explicitlyStopped','alarm_set','timer_set','PhoneConsent','setMoneyOnly','YuanshuBridge','YuanshuPush','YuanshuPhone','YuanshuDownloads','YuanshuDisplay','YuanshuFlash','YuanshuUpdate','yuanshu-phone-state','yuanshu-update','setCap','setBubble','openAccessibility','openNotificationAccess','installVersion','/api/phone/stream','/api/phone/result','/api/app/apk','getPluginManager','PhoneCommands','PhoneGrant','directBase','textZoom','setPortrait','takePending','canAuthenticate')
  foreach ($entry in $zip.Entries) {
    if ($entry.FullName -notmatch '^classes\d*\.dex$') { continue }
    $reader=[IO.BinaryReader]::new($entry.Open())
    try { $dex=[Text.Encoding]::ASCII.GetString($reader.ReadBytes($entry.Length)) } finally { $reader.Dispose() }
    $required=@($required | Where-Object { !$dex.Contains($_) })
  }
  $missing+=$required
} finally { $zip.Dispose() }
if ($missing.Count) { throw ("Missing mobile capabilities: "+($missing -join ', ')) }
if (!$Unsigned) {
  $cert=(& java -jar "$tools/lib/apksigner.jar" verify --print-certs $apkPath) -join " "
  if ($LASTEXITCODE -ne 0 -or $cert -notmatch 'certificate SHA-256 digest: ([0-9a-f]{64})') { throw 'Signature verification failed' }
  if (!$ExpectedSigner -or $Matches[1] -ne $ExpectedSigner) { throw 'Set YUANSHU_APK_SIGNER_SHA256 to the independently verified installed certificate digest' }
}
Write-Output "APK $Version capability check passed (unsigned=$Unsigned)"
