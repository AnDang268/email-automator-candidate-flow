# Quick Migration Runner - Asset Maintenance Logs
# Run this script to copy the migration to clipboard for pasting in Supabase Dashboard

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "🔧 ASSET MAINTENANCE LOGS MIGRATION" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

$migrationPath = "d:\Document\SOURCE\email-automator-candidate-flow\supabase\migrations\20260106000007_create_asset_maintenance_logs.sql"

# Check if file exists
if (-not (Test-Path $migrationPath)) {
    Write-Host "❌ Migration file not found: $migrationPath" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Migration file found!" -ForegroundColor Green
Write-Host ""
Write-Host "File: 20260106000007_create_asset_maintenance_logs.sql"
Write-Host "Purpose: Creates the 'asset_maintenance_logs' table to fix the 404 error."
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

Write-Host ""
Write-Host "🎉 Done! The maintenance history error should be resolved." -ForegroundColor Green
Write-Host "Please refresh your application and try opening the dialog again." -ForegroundColor White
Write-Host ""
