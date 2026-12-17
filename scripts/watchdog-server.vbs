' Keep YuanShu server alive: hidden watchdog invoked by the scheduled task.
Set sh = CreateObject("WScript.Shell")
sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""D:\pi-web\scripts\watchdog-server.ps1""", 0, False
