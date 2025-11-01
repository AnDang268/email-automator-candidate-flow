# PowerShell script to execute AI providers migration via Supabase REST API
# Run: .\run-ai-migration.ps1

Write-Host "🚀 Starting AI Providers Config Migration..." -ForegroundColor Cyan

# Read migration SQL file
$migrationPath = ".\supabase\migrations\20251101000000_simplify_ai_providers_config.sql"
$migrationSQL = Get-Content $migrationPath -Raw

# Supabase configuration from .env
$supabaseUrl = "https://gfsokdunlgahmjdarwaf.supabase.co"
$serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw"

# Execute via Supabase REST API (rpc call)
$headers = @{
    "apikey" = $serviceRoleKey
    "Authorization" = "Bearer $serviceRoleKey"
    "Content-Type" = "application/json"
}

Write-Host "📤 Executing migration function..." -ForegroundColor Yellow

# Call the migration function
$rpcEndpoint = "$supabaseUrl/rest/v1/rpc/migrate_ai_providers_list_to_rows"

try {
    $response = Invoke-RestMethod -Uri $rpcEndpoint -Method POST -Headers $headers -Body "{}"
    Write-Host "✅ Migration executed successfully!" -ForegroundColor Green
    
    # Verify results
    Write-Host "`n📊 Verifying new config rows..." -ForegroundColor Cyan
    
    $verifyEndpoint = "$supabaseUrl/rest/v1/app_config?key=like.ai.providers.*&select=key,value,is_encrypted,is_active&order=key"
    $configs = Invoke-RestMethod -Uri $verifyEndpoint -Method GET -Headers $headers
    
    Write-Host "`nFound $($configs.Count) new config rows:" -ForegroundColor Green
    $configs | ForEach-Object {
        $valueDisplay = if ($_.is_encrypted) { "***encrypted***" } else { $_.value }
        Write-Host "  - $($_.key): $valueDisplay (active: $($_.is_active))" -ForegroundColor Gray
    }
    
    # Check view
    Write-Host "`n📋 Checking ai_providers_config view..." -ForegroundColor Cyan
    $queryParams = "select=*&order=provider_id,setting"
    $viewEndpoint = "$supabaseUrl/rest/v1/ai_providers_config?$queryParams"
    $viewData = Invoke-RestMethod -Uri $viewEndpoint -Method GET -Headers $headers
    
    Write-Host "`nView contains $($viewData.Count) rows:" -ForegroundColor Green
    $viewData | Group-Object provider_id | ForEach-Object {
        Write-Host "`n  Provider: $($_.Name)" -ForegroundColor Yellow
        $_.Group | ForEach-Object {
            $val = if ($_.setting -eq 'api_key') { '***' } else { $_.value }
            Write-Host "    - $($_.setting): $val" -ForegroundColor Gray
        }
    }
    
    Write-Host "`n✅ Migration completed successfully!" -ForegroundColor Green
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Verify in Supabase Dashboard: Table Editor → app_config" -ForegroundColor Gray
    Write-Host "  2. Test CV import with real file" -ForegroundColor Gray
    Write-Host "  3. Check Vercel deployment logs" -ForegroundColor Gray
    
} catch {
    Write-Host "❌ Migration failed!" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "`nAlternative: Run migration manually in Supabase SQL Editor:" -ForegroundColor Yellow
    Write-Host "  1. Open: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql" -ForegroundColor Gray
    Write-Host "  2. Paste contents of: $migrationPath" -ForegroundColor Gray
    Write-Host "  3. Click Run button" -ForegroundColor Gray
}
