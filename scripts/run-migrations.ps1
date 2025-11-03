# PowerShell script to run Supabase migrations
# Updates AI prompts from 12 → 33 prompts

Write-Host "🚀 Starting Supabase migrations..." -ForegroundColor Green

# Check if Supabase CLI is installed
$supabaseExists = Get-Command supabase -ErrorAction SilentlyContinue
if (-not $supabaseExists) {
    Write-Host "❌ Supabase CLI not found. Installing via npm..." -ForegroundColor Red
    npm install -g supabase
}

# Login to Supabase
Write-Host "`n🔐 Checking Supabase login..." -ForegroundColor Cyan
npx supabase login

# Push migrations
Write-Host "`n📤 Pushing migrations to database..." -ForegroundColor Cyan
npx supabase db push

Write-Host "`n✅ Migrations completed!" -ForegroundColor Green

# Verification instructions
Write-Host "`n📊 To verify migrations, run this SQL query:" -ForegroundColor Yellow
Write-Host "`nSELECT COUNT(*) as total_prompts FROM ai_extraction_prompts;" -ForegroundColor White
Write-Host "Expected: 33 prompts`n" -ForegroundColor Gray

Write-Host "Or check details:" -ForegroundColor Yellow
Write-Host @"
SELECT field_name, display_name, priority, is_required
FROM ai_extraction_prompts
ORDER BY priority;
"@ -ForegroundColor White

Write-Host "`n🧪 Now you can test CV import!" -ForegroundColor Green
Write-Host "1. npm run dev" -ForegroundColor White
Write-Host "2. Upload BẠCH TU VAN - AC.pdf" -ForegroundColor White
Write-Host "3. Check Console (F12) for layout detection" -ForegroundColor White
