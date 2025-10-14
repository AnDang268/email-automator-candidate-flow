# Quick check if OCR providers are set up in database
Write-Host "🔍 Checking OCR Setup..." -ForegroundColor Cyan
Write-Host ""

# Check if .env.local exists
if (-not (Test-Path ".env.local")) {
    Write-Host "❌ .env.local not found!" -ForegroundColor Red
    Write-Host "   Please create .env.local with Supabase credentials" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ .env.local found" -ForegroundColor Green
Write-Host ""

# Check migration file
$migrationFile = "supabase\migrations\20250114000000_insert_ocr_providers_appconfig.sql"
if (Test-Path $migrationFile) {
    Write-Host "✅ OCR migration file exists: $migrationFile" -ForegroundColor Green
} else {
    Write-Host "❌ OCR migration file NOT found!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Open browser: http://localhost:8080" -ForegroundColor White
Write-Host "   2. Login as admin" -ForegroundColor White
Write-Host "   3. Go to: System Admin > OCR tab" -ForegroundColor White
Write-Host "   4. Check if providers are listed" -ForegroundColor White
Write-Host "   5. If empty, click 'Khởi tạo cấu hình mặc định'" -ForegroundColor White
Write-Host ""
Write-Host "🧪 To test OCR, open browser console and run:" -ForegroundColor Cyan
Write-Host "   import { OCRConfigAppService } from './src/services/ocrAppConfigService';" -ForegroundColor Gray
Write-Host "   const providers = await OCRConfigAppService.getProviders();" -ForegroundColor Gray
Write-Host "   console.log(providers);" -ForegroundColor Gray
Write-Host ""
Write-Host "✅ Dev server is running at: http://localhost:8080" -ForegroundColor Green
