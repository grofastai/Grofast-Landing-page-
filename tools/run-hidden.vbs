' Runs the follower update with no window, for the scheduled task.
' A visible console was once closed by hand part-way through a run, which
' killed it. Window style 0 = hidden; True = wait, so the task's status and
' time limit follow the real run. Started from tools\schedule-followers.ps1.
Set shell = CreateObject("WScript.Shell")
repo = CreateObject("Scripting.FileSystemObject").GetParentFolderName(CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName))
shell.CurrentDirectory = repo
code = shell.Run("cmd.exe /c node tools\update-followers.mjs --push >> logs\task-output.log 2>&1", 0, True)
WScript.Quit code
