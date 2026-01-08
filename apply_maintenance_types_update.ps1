# Quick Migration Runner - Update Maintenance Types
# Run this script to copy the migration to clipboard for pasting in Supabase Dashboard

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "🔧 UPDATE MAINTENANCE TYPES MIGRATION" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

$migrationPath = "d:\Document\SOURCE\email-automator-candidate-flow\supabase\migrations\20260108000000_update_maintenance_types.sql"

# Check if file exists
if (-not (Test-Path $migrationPath)) {
    Write-Host "❌ Migration file not found: $migrationPath" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Migration file found!" -ForegroundColor Green
Write-Host ""
Write-Host "File: 20260108000000_update_maintenance_types.sql"
Write-Host "Purpose: Removes hardcoding by moving maintenance types to app_config and adds 'WARRANTY'."
Write-Host ""
Write-Host "Action: Press ENTER to copy to clipboard..."
Write-Host ""
Read-Host

# Copy Migration to clipboard
Get-Content $migrationPath -Raw | Set-Clipboard
Write-Host "✅ SQL copied to clipboard!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 NOW DO THIS:" -ForegroundColor Cyan
Write-Host "1. Go to Supabase Dashboard: https://supabase.com/dashboard" -ForegroundColor White
Write-Host "2. Click 'SQL Editor' in left sidebar" -ForegroundColor White
Write-Host "3. Click 'New Query'" -ForegroundColor White
Write-Host "4. Press Ctrl+V to paste the SQL" -ForegroundColor White
Write-Host "5. Click 'Run' (or press F5)" -ForegroundColor White
Write-Host "6. Wait for 'Success' message" -ForegroundColor White
Write-Host ""
Write-Host "Press ENTER when done..." -ForegroundColor Yellow
Read-Host
