# Quick Migration Runner - Copy to Clipboard
# Run this script to copy each migration to clipboard for pasting in Supabase Dashboard

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "🚀 MIGRATION QUICK RUNNER" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

$migration1 = "d:\Document\SOURCE\email-automator-candidate-flow\supabase\migrations\20250114000000_insert_ocr_providers_appconfig.sql"
$migration2 = "d:\Document\SOURCE\email-automator-candidate-flow\supabase\migrations\20251014010000_create_ai_mapping_config.sql"

# Check if files exist
if (-not (Test-Path $migration1)) {
    Write-Host "❌ Migration 1 not found: $migration1" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $migration2)) {
    Write-Host "❌ Migration 2 not found: $migration2" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Both migration files found!" -ForegroundColor Green
Write-Host ""
Write-Host "============================================" -ForegroundColor Yellow
Write-Host "STEP 1: OCR Providers Migration" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Yellow
Write-Host "File: 20250114000000_insert_ocr_providers_appconfig.sql"
Write-Host "Purpose: Insert OCR providers into app_config"
Write-Host "Action: Press ENTER to copy to clipboard..."
Write-Host ""
Read-Host

# Copy Migration 1 to clipboard
Get-Content $migration1 -Raw | Set-Clipboard
Write-Host "✅ Migration 1 copied to clipboard!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 NOW DO THIS:" -ForegroundColor Cyan
Write-Host "1. Go to Supabase Dashboard: https://supabase.com/dashboard" -ForegroundColor White
Write-Host "2. Click 'SQL Editor' in left sidebar" -ForegroundColor White
Write-Host "3. Click 'New Query'" -ForegroundColor White
Write-Host "4. Press Ctrl+V to paste" -ForegroundColor White
Write-Host "5. Click 'Run' (or press F5)" -ForegroundColor White
Write-Host "6. Wait for success message" -ForegroundColor White
Write-Host ""
Write-Host "Press ENTER when done (after running in Supabase)..." -ForegroundColor Yellow
Read-Host

Write-Host ""
Write-Host "============================================" -ForegroundColor Yellow
Write-Host "STEP 2: AI Mapping Config Migration" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Yellow
Write-Host "File: 20251014010000_create_ai_mapping_config.sql"
Write-Host "Purpose: Create ai_mapping_config table with 20 fields"
Write-Host "Action: Press ENTER to copy to clipboard..."
Write-Host ""
Read-Host

# Copy Migration 2 to clipboard
Get-Content $migration2 -Raw | Set-Clipboard
Write-Host "✅ Migration 2 copied to clipboard!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 NOW DO THIS:" -ForegroundColor Cyan
Write-Host "1. In Supabase SQL Editor, click 'New Query' again" -ForegroundColor White
Write-Host "2. Press Ctrl+V to paste" -ForegroundColor White
Write-Host "3. Click 'Run' (or press F5)" -ForegroundColor White
Write-Host "4. Wait for success message" -ForegroundColor White
Write-Host ""
Write-Host "Press ENTER when done (after running in Supabase)..." -ForegroundColor Yellow
Read-Host

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "✅ VERIFICATION" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "Copying verification queries to clipboard..."
Write-Host ""

$verificationQueries = @"
-- ============================================
-- VERIFICATION QUERIES
-- ============================================
-- Run these in Supabase SQL Editor to verify migrations worked

-- 1. Check OCR Providers
SELECT 
  key,
  jsonb_array_length(value->'providers') as provider_count,
  value->'providers'->0->>'display_name' as tesseract,
  value->'providers'->1->>'display_name' as ocrspace,
  value->'providers'->2->>'display_name' as google_vision
FROM app_config 
WHERE key = 'ocr_providers_list';

-- Expected: 1 row, provider_count = 3

-- 2. Check AI Mapping Config
SELECT 
  config_name,
  enabled,
  (SELECT count(*) FROM jsonb_object_keys(field_mappings->'candidates')) as candidates_fields,
  (SELECT count(*) FROM jsonb_object_keys(field_mappings->'candidate_profiles')) as profiles_fields
FROM ai_mapping_config;

-- Expected: 1 row, config_name = 'default_cv_import_mapping', enabled = true, candidates_fields = 6, profiles_fields = 14

-- 3. Test AI Mapping Function
SELECT * FROM get_active_ai_mapping_config();

-- Expected: Returns the active config with all JSONB fields

-- 4. Check all database objects created
SELECT 
  'Tables' as object_type,
  count(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('app_config', 'ai_mapping_config')
UNION ALL
SELECT 
  'Functions' as object_type,
  count(*) as count
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name LIKE '%ai_mapping%'
UNION ALL
SELECT 
  'Policies' as object_type,
  count(*) as count
FROM pg_policies 
WHERE tablename = 'ai_mapping_config';

-- Expected: Tables = 2, Functions = 3, Policies = 2

-- ============================================
-- ALL DONE! 🎉
-- ============================================
"@

$verificationQueries | Set-Clipboard
Write-Host "✅ Verification queries copied to clipboard!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 NOW DO THIS:" -ForegroundColor Cyan
Write-Host "1. In Supabase SQL Editor, click 'New Query'" -ForegroundColor White
Write-Host "2. Press Ctrl+V to paste verification queries" -ForegroundColor White
Write-Host "3. Click 'Run' to verify everything worked" -ForegroundColor White
Write-Host ""
Write-Host "Press ENTER to continue..." -ForegroundColor Yellow
Read-Host

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "🎉 MIGRATIONS COMPLETE!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. ✅ Refresh your app (F5)" -ForegroundColor White
Write-Host "2. ✅ Go to System Admin → OCR tab" -ForegroundColor White
Write-Host "3. ✅ You should see 3 OCR providers" -ForegroundColor White
Write-Host "4. ✅ AI Mapping section should show config active" -ForegroundColor White
Write-Host "5. ✅ Try importing a PDF CV" -ForegroundColor White
Write-Host ""
Write-Host "📄 Full guide: RUN_MIGRATIONS_NOW.md" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press ENTER to exit..." -ForegroundColor Gray
Read-Host
