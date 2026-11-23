# Registers a Windows Scheduled Task to run bootstrap-local.ps1 at user logon.
# Run in an elevated PowerShell if Task Scheduler requires it.
param([string]$TaskName = "Trolly-Local-Bootstrap")
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'bootstrap-local.ps1'
if (-not (Test-Path $script)) { throw "Missing $script" }
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description 'Start Trolly local remake ports/services on logon' -Force | Out-Null
Write-Host "Registered scheduled task '$TaskName' (AtLogOn for $env:USERNAME) -> $script"
