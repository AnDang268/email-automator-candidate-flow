# ============================================================================
# PowerShell Script để trigger cleanup workflow qua GitHub API
# ============================================================================

Write-Host "🚀 Triggering Weekly Cleanup workflow via GitHub API..." -ForegroundColor Cyan
Write-Host ""

# Yêu cầu GitHub Personal Access Token
Write-Host "📝 Cần GitHub Personal Access Token để trigger workflow" -ForegroundColor Yellow
Write-Host ""
Write-Host "Nếu chưa có token:" -ForegroundColor Cyan
Write-Host "1. Truy cập: https://github.com/settings/tokens" -ForegroundColor White
Write-Host "2. Click 'Generate new token' → 'Generate new token (classic)'" -ForegroundColor White
Write-Host "3. Đặt tên: 'Workflow Trigger Token'" -ForegroundColor White
Write-Host "4. Chọn scope: 'workflow' (hoặc 'repo' nếu không có workflow)" -ForegroundColor White
Write-Host "5. Click 'Generate token' và copy" -ForegroundColor White
Write-Host ""

$token = Read-Host "Nhập GitHub Token (hoặc Enter để mở browser)"

if ([string]::IsNullOrWhiteSpace($token)) {
    Write-Host ""
    Write-Host "🌐 Mở browser để trigger thủ công..." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Hướng dẫn:" -ForegroundColor Cyan
    Write-Host "1. Trang sẽ mở trong browser" -ForegroundColor White
    Write-Host "2. Click nút 'Run workflow' (bên phải)" -ForegroundColor White
    Write-Host "3. Chọn branch: main" -ForegroundColor White
    Write-Host "4. Click 'Run workflow' (xác nhận)" -ForegroundColor White
    Write-Host ""
    Start-Sleep -Seconds 2
    Start-Process "https://github.com/AnDang268/email-automator-candidate-flow/actions/workflows/weekly-cleanup-all.yml"
    exit 0
}

Write-Host ""
Write-Host "🔄 Sending API request..." -ForegroundColor Cyan

# GitHub API endpoint
$repo = "AnDang268/email-automator-candidate-flow"
$workflow = "weekly-cleanup-all.yml"
$url = "https://api.github.com/repos/$repo/actions/workflows/$workflow/dispatches"

# Headers
$headers = @{
    "Authorization" = "Bearer $token"
    "Accept" = "application/vnd.github+json"
    "X-GitHub-Api-Version" = "2022-11-28"
}

# Body
$body = @{
    "ref" = "main"
} | ConvertTo-Json

try {
    # Gửi request
    $response = Invoke-RestMethod -Uri $url -Method Post -Headers $headers -Body $body -ContentType "application/json"

    Write-Host ""
    Write-Host "✅ Workflow triggered successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 Workflow sẽ chạy trong vài phút" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "🔍 Xem logs tại:" -ForegroundColor Cyan
    Write-Host "   https://github.com/$repo/actions/workflows/$workflow" -ForegroundColor White
    Write-Host ""

    # Mở browser
    Write-Host "🌐 Opening browser..." -ForegroundColor Yellow
    Start-Sleep -Seconds 2
    Start-Process "https://github.com/$repo/actions/workflows/$workflow"

    Write-Host ""
    Write-Host "✅ Done! Check browser for workflow status" -ForegroundColor Green

} catch {
    Write-Host ""
    Write-Host "❌ Failed to trigger workflow" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""

    if ($_.Exception.Response.StatusCode -eq 404) {
        Write-Host "⚠️  Token không có quyền 'workflow'" -ForegroundColor Yellow
        Write-Host "   Tạo token mới với scope 'workflow' hoặc 'repo'" -ForegroundColor Yellow
    } elseif ($_.Exception.Response.StatusCode -eq 401) {
        Write-Host "⚠️  Token không hợp lệ" -ForegroundColor Yellow
        Write-Host "   Kiểm tra lại token hoặc tạo token mới" -ForegroundColor Yellow
    }

    Write-Host ""
    Write-Host "Hoặc trigger thủ công qua browser:" -ForegroundColor Cyan
    Write-Host "   https://github.com/$repo/actions/workflows/$workflow" -ForegroundColor White
    Write-Host ""

    Start-Process "https://github.com/$repo/actions/workflows/$workflow"
}
