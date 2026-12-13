' 元枢启动器（2026-12-13）
' 无窗口拉起 launch-server.ps1：那里负责工作目录、按天日志、已在跑则跳过。
' 这个 VBS 只解决一件事——计划任务用 wscript 运行时不弹黑框。

Set sh = CreateObject("WScript.Shell")
ps = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""D:\pi-web\scripts\launch-server.ps1"""
sh.Run ps, 0, False
