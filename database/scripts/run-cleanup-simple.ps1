# Simple cleanup script for app_config
Write-Host "============================================================================"
Write-Host "Cleanup app_config: Remove AI & OCR Duplicates"
Write-Host "============================================================================"
Write-Host ""

# Load .env
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match '^([^=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            if ($key -and $value -and -not $key.StartsWith('#')) {
                [System.Environment]::SetEnvironmentVariable($key, $value, [System.EnvironmentVariableTarget]::Process)
            }
        }
    }
    Write-Host "Loaded .env file" -ForegroundColor Green
}

$SUPABASE_URL = $env:VITE_SUPABASE_URL
$SUPABASE_KEY = $env:SUPABASE_SERVICE_ROLE_KEY

# Remove quotes if present
$SUPABASE_URL = $SUPABASE_URL.Trim('"')
$SUPABASE_KEY = $SUPABASE_KEY.Trim('"')

if (-not $SUPABASE_URL -or -not $SUPABASE_KEY) {
    Write-Host "ERROR: Missing Supabase credentials" -ForegroundColor Red
    exit 1
}

Write-Host "Supabase URL: $SUPABASE_URL" -ForegroundColor Gray
Write-Host ""

# Confirm
Write-Host "This will DELETE 3 deprecated configs:" -ForegroundColor Yellow
Write-Host "  1. ai_providers_list" -ForegroundColor Yellow
Write-Host "  2. ai.gemini.api_key" -ForegroundColor Yellow
Write-Host "  3. ocr_providers_list" -ForegroundColor Yellow
Write-Host ""

$confirmation = Read-Host "Type YES to continue"
if ($confirmation -ne 'YES') {
    Write-Host "Cancelled" -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "Executing cleanup..." -ForegroundColor Cyan

# Delete ai_providers_list
Write-Host "1. Deleting ai_providers_list..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/app_config?key=eq.ai_providers_list&is_active=eq.false" `
        -Method Delete `
        -Headers @{
            "apikey" = $SUPABASE_KEY
            "Authorization" = "Bearer $SUPABASE_KEY"
            "Prefer" = "return=representation"
        }
    Write-Host "   SUCCESS: Deleted ai_providers_list" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

# Delete ai.gemini.api_key
Write-Host "2. Deleting ai.gemini.api_key..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/app_config?key=eq.ai.gemini.api_key&is_active=eq.false" `
        -Method Delete `
        -Headers @{
            "apikey" = $SUPABASE_KEY
            "Authorization" = "Bearer $SUPABASE_KEY"
            "Prefer" = "return=representation"
        }
    Write-Host "   SUCCESS: Deleted ai.gemini.api_key" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

# Delete ocr_providers_list
Write-Host "3. Deleting ocr_providers_list..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/app_config?key=eq.ocr_providers_list" `
        -Method Delete `
        -Headers @{
            "apikey" = $SUPABASE_KEY
            "Authorization" = "Bearer $SUPABASE_KEY"
            "Prefer" = "return=representation"
        }
    Write-Host "   SUCCESS: Deleted ocr_providers_list" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "============================================================================"
Write-Host "Cleanup Completed!" -ForegroundColor Green
Write-Host "============================================================================"
Write-Host ""

# Verify
Write-Host "Verifying..." -ForegroundColor Cyan
try {
    $check = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/app_config?key=in.(ai_providers_list,ai.gemini.api_key,ocr_providers_list)&select=key" `
        -Method Get `
        -Headers @{
            "apikey" = $SUPABASE_KEY
            "Authorization" = "Bearer $SUPABASE_KEY"
        }
    
    if ($check.Count -eq 0) {
        Write-Host "SUCCESS: All deprecated configs removed!" -ForegroundColor Green
    } else {
        Write-Host "WARNING: Some configs still exist:" -ForegroundColor Yellow
        $check | ForEach-Object { Write-Host "  - $($_.key)" -ForegroundColor Yellow }
    }
} catch {
    Write-Host "Could not verify: $_" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Test AI providers in System Admin -> AI/ML tab"
Write-Host "  2. Test OCR providers in System Admin -> OCR tab"
Write-Host "  3. Test CV import with AI extraction"
Write-Host ""
