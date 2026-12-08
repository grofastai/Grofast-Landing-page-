# Registers a Windows scheduled task that refreshes the follower counts twice
# a day and pushes them, which makes Vercel redeploy the site.
#
#   powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1                    # 10:00 and 18:00
#   powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1 -At 09:00,21:30    # other times
#   powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1 -Remove            # stop it
#
# It runs as you, only while you are signed in: it needs your Chrome and the
# GitHub sign-in Git already holds. If the PC was off at a set time it runs as
# soon as it is next on. It runs with no window: a visible console was once
# closed by hand part-way through, which killed the run.
# Output goes to logs\update-followers.log.
param(
  [string[]]$At = @('10:00', '18:00'),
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

# conhost --headless gives the run a console that is never shown.
$Action = New-ScheduledTaskAction -Execute 'conhost.exe' `
  -Argument "--headless cmd.exe /c `"`"$Node`" tools\update-followers.mjs --push >> logs\task-output.log 2>&1`"" `
  -WorkingDirectory $Repo
$Triggers = $At | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ }
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 30)

New-Item -ItemType Directory -Force (Join-Path $Repo 'logs') | Out-Null
Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Triggers -Settings $Settings `
  -Description 'Reads Instagram and YouTube follower counts for the testimonials site and pushes them to GitHub.' `
  -Force | Out-Null

Write-Output "Scheduled '$TaskName' daily at $($At -join ' and '), running in $Repo."
Write-Output "Run it now with: Start-ScheduledTask -TaskName '$TaskName'"
