# Trigger GitHub Actions Workflow via API
# This script triggers the cleanup workflow to delete old workflow runs

param(
    [string]$WorkflowFile = "cleanup-before-oct15.yml"
)

Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║    TRIGGER GITHUB ACTIONS WORKFLOW - AUTO CLEANUP        ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# GitHub repository info
$owner = "AnDang268"
$repo = "email-automator-candidate-flow"
$workflow = $WorkflowFile

Write-Host "Repository: $owner/$repo" -ForegroundColor White
Write-Host "Workflow: $workflow" -ForegroundColor White
Write-Host ""

# Check if GitHub token exists
$token = $env:GITHUB_TOKEN
if (-not $token) {
    Write-Host "❌ ERROR: GITHUB_TOKEN not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please set your GitHub Personal Access Token:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. Create token at: https://github.com/settings/tokens" -ForegroundColor White
    Write-Host "   - Select 'repo' and 'workflow' scopes" -ForegroundColor Gray
    Write-Host ""
    Write-Host "2. Set environment variable:" -ForegroundColor White
    Write-Host "   `$env:GITHUB_TOKEN = 'your_token_here'" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "3. Run this script again" -ForegroundColor White
    Write-Host ""
    Write-Host "ALTERNATIVE: Manual trigger (easier)" -ForegroundColor Yellow
    Write-Host "  https://github.com/$owner/$repo/actions" -ForegroundColor Blue
    exit 1
}

Write-Host "✅ GitHub token found" -ForegroundColor Green
Write-Host ""
Write-Host "Triggering workflow..." -ForegroundColor Yellow

# GitHub API endpoint
$uri = "https://api.github.com/repos/$owner/$repo/actions/workflows/$workflow/dispatches"

# Request headers
$headers = @{
    "Accept" = "application/vnd.github+json"
    "Authorization" = "Bearer $token"
    "X-GitHub-Api-Version" = "2022-11-28"
}

# Request body
$body = @{
    ref = "main"
} | ConvertTo-Json

try {
    # Trigger workflow
    $response = Invoke-RestMethod -Uri $uri -Method Post -Headers $headers -Body $body -ContentType "application/json"
    
    Write-Host ""
    Write-Host "✅ Workflow triggered successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 Check status at:" -ForegroundColor Cyan
    Write-Host "  https://github.com/$owner/$repo/actions" -ForegroundColor Blue
    Write-Host ""
    Write-Host "⏱️  Expected completion: ~2 minutes" -ForegroundColor Gray
    Write-Host ""
    Write-Host "🎯 This will delete all workflow runs before Oct 15, 2025" -ForegroundColor Yellow
    
} catch {
    Write-Host ""
    Write-Host "❌ Failed to trigger workflow" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Gray
    Write-Host ""
    
    if ($_.Exception.Response.StatusCode -eq 404) {
        Write-Host "Possible issues:" -ForegroundColor Yellow
        Write-Host "  • Workflow file not found on GitHub" -ForegroundColor Gray
        Write-Host "  • Check if file exists: .github/workflows/$workflow" -ForegroundColor Gray
    } elseif ($_.Exception.Response.StatusCode -eq 401) {
        Write-Host "Possible issues:" -ForegroundColor Yellow
        Write-Host "  • Invalid GitHub token" -ForegroundColor Gray
        Write-Host "  • Token missing 'workflow' scope" -ForegroundColor Gray
    }
    
    Write-Host ""
    Write-Host "MANUAL TRIGGER (recommended):" -ForegroundColor Cyan
    Write-Host "  https://github.com/$owner/$repo/actions/workflows/$workflow" -ForegroundColor Blue
    Write-Host ""
    
    exit 1
}
