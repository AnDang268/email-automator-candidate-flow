# Auto Migration Script for Windows
# Runs database migration via Supabase CLI

Write-Host "🚀 Auto Database Migration" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Check if supabase CLI is installed
$supabaseCli = Get-Command supabase -ErrorAction SilentlyContinue
if (-not $supabaseCli) {
    Write-Host "❌ Supabase CLI not found" -ForegroundColor Red
    Write-Host "📦 Installing Supabase CLI..." -ForegroundColor Yellow
    npm install -g supabase
}

# Get project ref from .env
$envContent = Get-Content .env -Raw
$projectRef = if ($envContent -match 'VITE_SUPABASE_URL="https://([^.]+)\.supabase\.co"') { $Matches[1] } else { $null }

if (-not $projectRef) {
    Write-Host "❌ Could not find project ref in .env" -ForegroundColor Red
    exit 1
}

Write-Host "📍 Project: $projectRef" -ForegroundColor Green
Write-Host ""

# Link to project
Write-Host "🔗 Linking to Supabase project..." -ForegroundColor Yellow
supabase link --project-ref $projectRef

# Run migrations
Write-Host ""
Write-Host "📊 Running pre-migration check..." -ForegroundColor Yellow
supabase db execute --file scripts/check-database-data.sql

Write-Host ""
Write-Host "⏳ Starting migration in 5 seconds... (Ctrl+C to cancel)" -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "🔄 Step 1: Merging network_devices → basic_assets..." -ForegroundColor Cyan
supabase db execute --file database/migrations/merge-network-devices-to-basic-assets.sql

Write-Host ""
Write-Host "🔄 Step 2: Merging assets → basic_assets..." -ForegroundColor Cyan
supabase db execute --file database/migrations/merge-assets-to-basic-assets.sql

Write-Host ""
Write-Host "📊 Running post-migration check..." -ForegroundColor Yellow
supabase db execute --file scripts/check-database-data.sql

Write-Host ""
Write-Host "✅ Migration completed!" -ForegroundColor Green
Write-Host ""
Write-Host "🗑️  Dropping redundant tables in 5 seconds... (Ctrl+C to cancel)" -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "🗑️  Dropping network_devices table..." -ForegroundColor Yellow
supabase db execute --sql "DROP TABLE IF EXISTS network_devices CASCADE;"

Write-Host "🗑️  Dropping assets table..." -ForegroundColor Yellow
supabase db execute --sql "DROP TABLE IF EXISTS assets CASCADE;"

Write-Host ""
Write-Host "✅ ALL DONE!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "📦 Backup tables preserved:" -ForegroundColor Yellow
Write-Host "   - network_devices_backup_20251004"
Write-Host "   - assets_backup_20251004"
Write-Host ""
Write-Host "📊 Final structure: 3 tables (basic_assets, user_resources, contracts)" -ForegroundColor Green
