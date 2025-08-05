@echo off
echo ============================================================================
echo 🗑️ VERCEL DEPLOYMENT CLEANUP - BATCH RUNNER
echo ============================================================================
echo.

REM Set your project name here
set PROJECT_NAME=email-automator-candidate-flow

REM Set cutoff date (deployments older than this will be deleted)
set CUTOFF_DATE=2025-07-31

echo 📁 Project: %PROJECT_NAME%
echo 📅 Cutoff Date: %CUTOFF_DATE%
echo ⚠️  Deleting deployments older than July 31, 2025
echo.

REM Check if PowerShell script exists
if not exist "Cleanup-VercelDeployments.ps1" (
    echo ❌ Error: Cleanup-VercelDeployments.ps1 not found!
    echo Please make sure the PowerShell script is in the same directory.
    pause
    exit /b 1
)

echo 🔍 Running DRY RUN first (safe preview mode)...
echo.
powershell.exe -ExecutionPolicy Bypass -File "Cleanup-VercelDeployments.ps1" -ProjectName "%PROJECT_NAME%" -CutoffDate "%CUTOFF_DATE%" -DryRun $true

echo.
echo ============================================================================
echo 🤔 Do you want to proceed with ACTUAL CLEANUP?
echo ⚠️  WARNING: This will permanently delete old deployments!
echo ============================================================================
set /p CONFIRM="Type 'YES' to continue with actual cleanup, or any other key to exit: "

if /i "%CONFIRM%"=="YES" (
    echo.
    echo 🗑️ Starting ACTUAL CLEANUP...
    echo.
    powershell.exe -ExecutionPolicy Bypass -File "Cleanup-VercelDeployments.ps1" -ProjectName "%PROJECT_NAME%" -CutoffDate "%CUTOFF_DATE%" -DryRun $false
) else (
    echo.
    echo ✅ Cleanup cancelled. No deployments were deleted.
)

echo.
echo 🎉 Script completed!
pause
