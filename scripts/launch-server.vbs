' 元枢启动器（2026-12-13）
' 无窗口拉起 launch-server.ps1：那里负责工作目录、按天日志、已在跑则跳过。
' 这个 VBS 只解决一件事——计划任务用 wscript 运行时不弹黑框。

Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptPath = fso.BuildPath(fso.GetParentFolderName(WScript.ScriptFullName), "launch-server.ps1")
ps = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & scriptPath & """"
sh.Run ps, 0, False
