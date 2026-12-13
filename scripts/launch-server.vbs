' 元枢启动器（2026-12-13）
' 为什么需要它：D:\pi-web 这套是"以用户身份跑"，需要显式设置工作目录，
' 而且要以隐藏窗口启动（不要弹黑框）。
' 计划任务在用户登录时调用本脚本；C 盘那套 SYSTEM 服务已禁用，不会再抢 8787。

Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "D:\pi-web"

' 已经在跑就别再起一份（8787 被占用时 server.mjs 自己会退出，但提前判断更干净）
Set fso = CreateObject("Scripting.FileSystemObject")
already = False
On Error Resume Next
Set exec = sh.Exec("cmd /c netstat -ano | findstr /C:""LISTENING"" | findstr /C:"":8787""")
If Err.Number = 0 Then
  out = exec.StdOut.ReadAll
  If Len(Trim(out)) > 0 Then already = True
End If
On Error GoTo 0

If already Then
  WScript.Quit 0
End If

sh.Run """C:\Program Files\nodejs\node.exe"" server.mjs", 0, False
