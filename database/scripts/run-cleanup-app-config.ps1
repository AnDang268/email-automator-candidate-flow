# ============================================================================
# PowerShell Script: Execute app_config AI & OCR Cleanup
# ============================================================================
# Purpose: Run cleanup_app_config_ai_ocr_duplicates.sql safely
# Date: 2025-11-01
# ============================================================================

Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "  Cleanup app_config: Remove AI & OCR Duplicates" -ForegroundColor Cyan
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host ""

# Load environment variables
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
    Write-Host "✅ Loaded .env file" -ForegroundColor Green
} else {
    Write-Host "⚠️ .env file not found" -ForegroundColor Yellow
}

# Get Supabase credentials
$SUPABASE_URL = $env:VITE_SUPABASE_URL
$SUPABASE_SERVICE_KEY = $env:SUPABASE_SERVICE_ROLE_KEY

if (-not $SUPABASE_URL -or -not $SUPABASE_SERVICE_KEY) {
    Write-Host "❌ Missing Supabase credentials in .env" -ForegroundColor Red
    Write-Host "   Required: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY" -ForegroundColor Red
    exit 1
}

Write-Host "🔗 Supabase URL: $SUPABASE_URL" -ForegroundColor Gray
Write-Host ""

# ============================================================================
# STEP 1: Show current state (BEFORE cleanup)
# ============================================================================

Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host "STEP 1: Current State (BEFORE Cleanup)" -ForegroundColor Yellow
Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host ""

$checkQuery = @"
SELECT 
  key,
  category,
  is_active,
  CASE 
    WHEN key = 'ai_providers_list' THEN '⚠️ DEPRECATED (contains exposed API key)'
    WHEN key = 'ai.gemini.api_key' THEN '⚠️ DEPRECATED (migrated to ai.providers.gemini.api_key)'
    WHEN key = 'ocr_providers_list' THEN '⚠️ CONTAINS HARDCODED API KEY'
    ELSE 'OK'
  END as status
FROM app_config 
WHERE key IN ('ai_providers_list', 'ai.gemini.api_key', 'ocr_providers_list')
ORDER BY key;
"@

Write-Host "🔍 Checking deprecated configs..." -ForegroundColor Cyan
$checkBody = @{
    query = $checkQuery
} | ConvertTo-Json

try {
    $checkResponse = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/rpc/exec_sql" `
        -Method Post `
        -Headers @{
            "apikey" = $SUPABASE_SERVICE_KEY
            "Authorization" = "Bearer $SUPABASE_SERVICE_KEY"
            "Content-Type" = "application/json"
        } `
        -Body $checkBody
    
    Write-Host "Found deprecated configs:" -ForegroundColor Yellow
    $checkResponse | ConvertTo-Json -Depth 3
    Write-Host ""
} catch {
    Write-Host "⚠️ Could not check current state: $_" -ForegroundColor Yellow
}

# ============================================================================
# STEP 2: Confirm execution
# ============================================================================

Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host "STEP 2: Confirm Cleanup Execution" -ForegroundColor Yellow
Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host ""

Write-Host "This will DELETE the following configs from app_config:" -ForegroundColor Yellow
Write-Host "  1. ai_providers_list (deprecated JSON format)" -ForegroundColor Yellow
Write-Host "  2. ai.gemini.api_key (deprecated, migrated to ai.providers.gemini.api_key)" -ForegroundColor Yellow
Write-Host "  3. ocr_providers_list (contains hardcoded API key K87989264488957)" -ForegroundColor Yellow
Write-Host ""
Write-Host "⚠️ This action cannot be undone!" -ForegroundColor Red
Write-Host ""

$confirmation = Read-Host "Type 'YES' to continue, or anything else to cancel"

if ($confirmation -ne 'YES') {
    Write-Host "❌ Cleanup cancelled by user" -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "✅ Confirmed. Proceeding with cleanup..." -ForegroundColor Green
Write-Host ""

# ============================================================================
# STEP 3: Execute cleanup SQL
# ============================================================================

Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host "STEP 3: Executing Cleanup Script" -ForegroundColor Yellow
Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host ""

$sqlFile = "database/scripts/cleanup_app_config_ai_ocr_duplicates.sql"

if (-not (Test-Path $sqlFile)) {
    Write-Host "❌ SQL file not found: $sqlFile" -ForegroundColor Red
    exit 1
}

$sqlContent = Get-Content $sqlFile -Raw

Write-Host "📄 Reading SQL file: $sqlFile" -ForegroundColor Cyan
Write-Host "📤 Executing cleanup..." -ForegroundColor Cyan
Write-Host ""

# Split SQL by semicolon and execute each statement
$statements = $sqlContent -split ';' | Where-Object { $_.Trim() -and $_.Trim() -notmatch '^--' }

$successCount = 0
$errorCount = 0

foreach ($statement in $statements) {
    $trimmed = $statement.Trim()
    
    # Skip comments and empty statements
    if (-not $trimmed -or $trimmed.StartsWith('--') -or $trimmed -eq 'BEGIN' -or $trimmed -eq 'COMMIT') {
        continue
    }
    
    try {
        $body = @{
            query = $trimmed
        } | ConvertTo-Json
        
        $response = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/rpc/exec_sql" `
            -Method Post `
            -Headers @{
                "apikey" = $SUPABASE_SERVICE_KEY
                "Authorization" = "Bearer $SUPABASE_SERVICE_KEY"
                "Content-Type" = "application/json"
            } `
            -Body $body
        
        $successCount++
        Write-Host "✅ Statement executed successfully" -ForegroundColor Green
        
        if ($response) {
            Write-Host "   Result:" -ForegroundColor Gray
            $response | ConvertTo-Json -Depth 3 | Write-Host -ForegroundColor Gray
        }
    } catch {
        $errorCount++
        Write-Host "❌ Error executing statement: $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "📊 Execution Summary:" -ForegroundColor Cyan
Write-Host "   Success: $successCount statements" -ForegroundColor Green
Write-Host "   Errors: $errorCount statements" -ForegroundColor $(if ($errorCount -gt 0) { "Red" } else { "Gray" })
Write-Host ""

# ============================================================================
# STEP 4: Verify cleanup results
# ============================================================================

Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host "STEP 4: Verify Cleanup Results" -ForegroundColor Yellow
Write-Host "============================================================================" -ForegroundColor Yellow
Write-Host ""

$verifyQuery = @"
-- Check if deprecated keys still exist
SELECT 
  COUNT(*) as remaining_deprecated
FROM app_config 
WHERE key IN ('ai_providers_list', 'ai.gemini.api_key', 'ocr_providers_list');
"@

Write-Host "🔍 Checking cleanup results..." -ForegroundColor Cyan
$verifyBody = @{
    query = $verifyQuery
} | ConvertTo-Json

try {
    $verifyResponse = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/rpc/exec_sql" `
        -Method Post `
        -Headers @{
            "apikey" = $SUPABASE_SERVICE_KEY
            "Authorization" = "Bearer $SUPABASE_SERVICE_KEY"
            "Content-Type" = "application/json"
        } `
        -Body $verifyBody
    
    $remaining = $verifyResponse[0].remaining_deprecated
    
    if ($remaining -eq 0) {
        Write-Host "✅ All deprecated configs successfully removed!" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Warning: $remaining deprecated config(s) still remain" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️ Could not verify cleanup: $_" -ForegroundColor Yellow
}

Write-Host ""

# Show remaining AI configs
$aiConfigsQuery = @"
SELECT 
  key,
  CASE 
    WHEN encrypted_value IS NOT NULL THEN '(encrypted)'
    ELSE substring(value::text, 1, 50)
  END as value_preview,
  is_active
FROM app_config 
WHERE category = 'ai' AND is_active = true
ORDER BY key;
"@

Write-Host "📋 Remaining AI configs:" -ForegroundColor Cyan
$aiBody = @{
    query = $aiConfigsQuery
} | ConvertTo-Json

try {
    $aiResponse = Invoke-RestMethod -Uri "$SUPABASE_URL/rest/v1/rpc/exec_sql" `
        -Method Post `
        -Headers @{
            "apikey" = $SUPABASE_SERVICE_KEY
            "Authorization" = "Bearer $SUPABASE_SERVICE_KEY"
            "Content-Type" = "application/json"
        } `
        -Body $aiBody
    
    $aiResponse | Format-Table -AutoSize
} catch {
    Write-Host "⚠️ Could not fetch AI configs: $_" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "============================================================================" -ForegroundColor Green
Write-Host "✅ Cleanup Completed!" -ForegroundColor Green
Write-Host "============================================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Test AI providers in System Admin → AI/ML tab" -ForegroundColor Gray
Write-Host "  2. Test OCR providers in System Admin → OCR tab" -ForegroundColor Gray
Write-Host "  3. Test CV import with AI extraction" -ForegroundColor Gray
Write-Host ""
