# ============================================================================
# PowerShell Script để trigger cleanup workflow ngay lập tức
# ============================================================================

Write-Host "🚀 Triggering Weekly Cleanup workflow..." -ForegroundColor Cyan
Write-Host ""

# Kiểm tra gh CLI
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-Host "❌ GitHub CLI (gh) chưa được cài đặt" -ForegroundColor Red
    Write-Host ""
    Write-Host "📦 Cài đặt nhanh:" -ForegroundColor Yellow
    Write-Host "   winget install GitHub.cli" -ForegroundColor White
    Write-Host ""
    Write-Host "Hoặc trigger thủ công qua browser:" -ForegroundColor Yellow
    Write-Host "   https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml" -ForegroundColor Cyan
    Write-Host ""
    Read-Host "Press Enter to open browser"
    Start-Process "https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml"
    exit 0
}

Write-Host "✅ GitHub CLI detected" -ForegroundColor Green

# Kiểm tra authentication
$authStatus = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Chưa đăng nhập GitHub CLI" -ForegroundColor Red
    Write-Host "🔐 Đăng nhập ngay bây giờ..." -ForegroundColor Yellow
    gh auth login

    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Đăng nhập thất bại" -ForegroundColor Red
        exit 1
    }
}

Write-Host "✅ GitHub CLI authenticated" -ForegroundColor Green
Write-Host ""

# Trigger workflow
Write-Host "🚀 Triggering workflow: Weekly Cleanup All" -ForegroundColor Cyan

gh workflow run weekly-cleanup-all.yml --repo AnDang268/email-automator-candidate-flow

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Workflow triggered successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 Workflow sẽ chạy trong vài phút" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "🔍 Xem logs tại:" -ForegroundColor Cyan
    Write-Host "   https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml" -ForegroundColor White
    Write-Host ""

    # Đợi 3 giây rồi mở browser
    Write-Host "🌐 Opening browser in 3 seconds..." -ForegroundColor Yellow
    Start-Sleep -Seconds 3
    Start-Process "https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml"

    Write-Host ""
    Write-Host "✅ Done! Check browser for workflow status" -ForegroundColor Green
} else {
    Write-Host "❌ Failed to trigger workflow" -ForegroundColor Red
    Write-Host ""
    Write-Host "Trigger thủ công qua browser:" -ForegroundColor Yellow
    Write-Host "   https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml" -ForegroundColor Cyan
    Write-Host "   Click 'Run workflow' button" -ForegroundColor White
    exit 1
}
