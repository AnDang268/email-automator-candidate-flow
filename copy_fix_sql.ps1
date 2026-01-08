# Fix Maintenance Full - Helper Script
# Run this to copy the SQL to clipboard

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "🔧 FULL FIX FOR MAINTENANCE LOGS" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

$migrationPath = "d:\Document\SOURCE\email-automator-candidate-flow\FIX_CATEGORIES.sql"

if (-not (Test-Path $migrationPath)) {
    Write-Host "❌ File not found: $migrationPath" -ForegroundColor Red
    exit 1
}

# Copy to clipboard
Get-Content $migrationPath -Raw | Set-Clipboard
Write-Host "✅ SQL copied to clipboard!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 INSTRUCTIONS:" -ForegroundColor Cyan
Write-Host "1. Go to Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql" -ForegroundColor White
Write-Host "2. Click 'New Query'" -ForegroundColor White
Write-Host "3. Paste (Ctrl+V) and Run" -ForegroundColor White
Write-Host "4. Check that it says 'Success'" -ForegroundColor White
Write-Host ""
Write-Host "Press ENTER when done..." -ForegroundColor Yellow
Read-Host
