# ============================================================================
# PowerShell Script để dọn dẹp GitHub Actions workflow runs (Windows)
# ============================================================================

$REPO = "AnDang268/email-automator-candidate-flow"

Write-Host "🧹 Dọn dẹp GitHub Actions workflow runs..." -ForegroundColor Cyan
Write-Host "Repository: $REPO" -ForegroundColor Yellow
Write-Host ""

# Kiểm tra gh CLI
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-Host "❌ GitHub CLI (gh) chưa được cài đặt" -ForegroundColor Red
    Write-Host "📦 Tải về: https://cli.github.com/" -ForegroundColor Yellow
    Write-Host "📦 Hoặc chạy: winget install GitHub.cli" -ForegroundColor Yellow
    exit 1
}

# Kiểm tra authentication
$authStatus = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Chưa đăng nhập GitHub CLI" -ForegroundColor Red
    Write-Host "🔐 Chạy: gh auth login" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ GitHub CLI đã sẵn sàng" -ForegroundColor Green
Write-Host ""

# Lấy danh sách workflows
Write-Host "📋 Lấy danh sách workflows..." -ForegroundColor Cyan
$workflows = gh api "repos/$REPO/actions/workflows" --jq '.workflows[] | .id' | ConvertFrom-Json

if (-not $workflows) {
    Write-Host "❌ Không tìm thấy workflows nào" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Tìm thấy $($workflows.Count) workflows" -ForegroundColor Green
Write-Host ""

# Đếm tổng số runs
Write-Host "📊 Đang đếm workflow runs..." -ForegroundColor Cyan
$totalRuns = 0
foreach ($workflowId in $workflows) {
    $count = gh api "repos/$REPO/actions/workflows/$workflowId/runs" --jq '.total_count'
    $totalRuns += [int]$count
}

Write-Host "📊 Tổng số workflow runs: $totalRuns" -ForegroundColor Yellow
Write-Host ""

if ($totalRuns -eq 0) {
    Write-Host "✅ Không có runs nào cần xóa" -ForegroundColor Green
    exit 0
}

# Xác nhận
$confirmation = Read-Host "🗑️  Xóa tất cả $totalRuns workflow runs? (y/N)"
if ($confirmation -ne 'y' -and $confirmation -ne 'Y') {
    Write-Host "❌ Đã hủy" -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "🚀 Bắt đầu xóa..." -ForegroundColor Cyan
Write-Host ""

$deletedCount = 0
$errorCount = 0

# Xóa runs cho từng workflow
foreach ($workflowId in $workflows) {
    Write-Host "🔄 Xử lý workflow ID: $workflowId" -ForegroundColor Cyan

    # Lấy tất cả runs
    $runIds = gh api "repos/$REPO/actions/workflows/$workflowId/runs" `
        --paginate `
        --jq '.workflow_runs[] | .id'

    if (-not $runIds) {
        Write-Host "  ℹ️  Không có runs nào" -ForegroundColor Gray
        continue
    }

    # Convert sang array nếu chỉ có 1 item
    if ($runIds -is [string]) {
        $runIds = @($runIds)
    }

    # Xóa từng run
    foreach ($runId in $runIds) {
        try {
            gh api "repos/$REPO/actions/runs/$runId" -X DELETE 2>&1 | Out-Null

            if ($LASTEXITCODE -eq 0) {
                $deletedCount++
                Write-Host "  🗑️  Đã xóa: $deletedCount/$totalRuns runs" -NoNewline -ForegroundColor Green
                Write-Host "`r" -NoNewline
            } else {
                $errorCount++
            }
        }
        catch {
            $errorCount++
        }

        # Tránh rate limit
        if ($deletedCount % 50 -eq 0) {
            Start-Sleep -Milliseconds 500
        }
    }

    Write-Host ""
}

Write-Host ""
Write-Host "✅ Hoàn tất!" -ForegroundColor Green
Write-Host "📊 Đã xóa: $deletedCount runs" -ForegroundColor Cyan
Write-Host "❌ Lỗi: $errorCount runs" -ForegroundColor Red
Write-Host "💾 Đã tiết kiệm tài nguyên GitHub Actions" -ForegroundColor Green
