# PowerShell script to create a scheduled task for automated cleanup
# This script sets up a Windows scheduled task to run the cleanup automatically

param(
    [string]$TaskName = "AutomatedCleanupJuly2025",
    [string]$ScheduleTime = "02:00",  # 2:00 AM
    [ValidateSet("Daily", "Weekly", "Monthly")]
    [string]$Frequency = "Weekly",
    [string]$ScriptPath = $null
)

# Get the script path automatically if not provided
if (-not $ScriptPath) {
    $ScriptPath = Join-Path (Get-Location) "automated-cleanup-july-2025.ps1"
}

Write-Host "🕐 Setting up automated scheduled task for cleanup..." -ForegroundColor Cyan
Write-Host "Task Name: $TaskName" -ForegroundColor White
Write-Host "Schedule: $Frequency at $ScheduleTime" -ForegroundColor White
Write-Host "Script: $ScriptPath" -ForegroundColor White
Write-Host ""

# Check if script exists
if (-not (Test-Path $ScriptPath)) {
    Write-Error "Cleanup script not found at: $ScriptPath"
    exit 1
}

try {
    # Create the scheduled task action
    $action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-ExecutionPolicy Bypass -File `"$ScriptPath`""
    
    # Create the scheduled task trigger based on frequency
    switch ($Frequency) {
        "Daily" {
            $trigger = New-ScheduledTaskTrigger -Daily -At $ScheduleTime
        }
        "Weekly" {
            $trigger = New-ScheduledTaskTrigger -Weekly -At $ScheduleTime -DaysOfWeek Sunday
        }
        "Monthly" {
            $trigger = New-ScheduledTaskTrigger -Weekly -At $ScheduleTime -WeeksInterval 4
        }
    }
    
    # Create task settings
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
    
    # Create the principal (run as current user)
    $principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive
    
    # Register the scheduled task
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force
    
    Write-Host "✅ Scheduled task '$TaskName' created successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Task Details:" -ForegroundColor Yellow
    Write-Host "- Runs $Frequency at $ScheduleTime" -ForegroundColor White
    Write-Host "- Executes cleanup script: $ScriptPath" -ForegroundColor White
    Write-Host "- Task can be managed via Task Scheduler (taskschd.msc)" -ForegroundColor White
    Write-Host ""
    
    # Show how to manage the task
    Write-Host "Management Commands:" -ForegroundColor Yellow
    Write-Host "- View task: Get-ScheduledTask -TaskName '$TaskName'" -ForegroundColor White
    Write-Host "- Run task now: Start-ScheduledTask -TaskName '$TaskName'" -ForegroundColor White
    Write-Host "- Disable task: Disable-ScheduledTask -TaskName '$TaskName'" -ForegroundColor White
    Write-Host "- Remove task: Unregister-ScheduledTask -TaskName '$TaskName' -Confirm:`$false" -ForegroundColor White
    
} catch {
    Write-Error "Failed to create scheduled task: $($_.Exception.Message)"
    exit 1
}

# Optional: Test run in preview mode
$response = Read-Host "`nWould you like to test the cleanup script in preview mode now? (y/N)"
if ($response -eq 'y' -or $response -eq 'Y') {
    Write-Host "`nRunning cleanup script in preview mode..." -ForegroundColor Cyan
    & $ScriptPath -WhatIf
}
