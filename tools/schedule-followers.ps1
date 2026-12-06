# Registers a Windows scheduled task that refreshes the follower counts every
# day and pushes them, which makes Vercel redeploy the site.
#
#   powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1            # daily at 10:00
#   powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1 -At 21:30  # another time
#   powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1 -Remove    # stop it
#
# It runs as you, only while you are signed in: it needs your Chrome and the
# GitHub sign-in Git already holds. If the PC was off at the set time it runs
# as soon as it is next on. Output goes to logs\update-followers.log.
param(
  [string]$At = '10:00',
  [switch]$Remove
)

$TaskName = 'Grofast follower counts'

if ($Remove) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Output "Removed '$TaskName'."
  return
}

$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Node = (Get-Command node -ErrorAction Stop).Source

$Action = New-ScheduledTaskAction -Execute 'cmd.exe' `
  -Argument "/c `"`"$Node`" tools\update-followers.mjs --push >> logs\task-output.log 2>&1`"" `
  -WorkingDirectory $Repo
$Trigger = New-ScheduledTaskTrigger -Daily -At $At
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 30)

New-Item -ItemType Directory -Force (Join-Path $Repo 'logs') | Out-Null
Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings `
  -Description 'Reads Instagram and YouTube follower counts for the testimonials site and pushes them to GitHub.' `
  -Force | Out-Null

Write-Output "Scheduled '$TaskName' daily at $At, running in $Repo."
Write-Output "Run it now with: Start-ScheduledTask -TaskName '$TaskName'"
