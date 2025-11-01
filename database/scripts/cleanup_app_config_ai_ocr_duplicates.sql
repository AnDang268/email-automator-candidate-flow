-- ============================================================================
-- Cleanup app_config: Remove AI & OCR Duplicate/Deprecated Entries
-- ============================================================================
-- Purpose: Remove deprecated configs after migration to new format
-- Date: 2025-11-01
-- Compliance: Rule #4 (Configuration Management) - Database-driven only
-- ============================================================================

-- BEFORE: 56 rows in app_config
-- AFTER: ~52 rows (4 deprecated rows removed)

BEGIN;

-- ============================================================================
-- SECTION 1: AI Configuration Cleanup
-- ============================================================================

-- 1.1: Delete deprecated ai_providers_list (JSON format - migrated to individual rows)
-- This row contains EXPOSED API KEY in plaintext JSON - security risk
DELETE FROM app_config 
WHERE key = 'ai_providers_list' 
  AND is_active = false
RETURNING 
  key, 
  substring(value::text, 1, 100) as value_preview,
  description;

-- Expected: 1 row deleted
-- key: ai_providers_list
-- value: [{"id":"gemini-2.5-flash","apiKey":"AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg",...}]
-- ⚠️ This JSON contained exposed API key - security violation


-- 1.2: Delete deprecated ai.gemini.api_key (old format)
-- Migrated to: ai.providers.gemini.api_key
DELETE FROM app_config 
WHERE key = 'ai.gemini.api_key' 
  AND is_active = false
RETURNING 
  key, 
  CASE 
    WHEN encrypted_value IS NOT NULL THEN '(encrypted - ' || length(encrypted_value) || ' chars)'
    ELSE value
  END as value_info,
  description;

-- Expected: 1 row deleted
-- key: ai.gemini.api_key
-- encrypted_value: (encrypted)
-- description: "DEPRECATED: Migrated to ai.providers.gemini.api_key"


-- ============================================================================
-- SECTION 2: OCR Configuration Cleanup
-- ============================================================================

-- 2.1: Delete ocr_providers_list (JSON format - migrated to database tables)
-- This row contains HARDCODED API KEY K87989264488957 in plaintext - security risk
-- OCR now uses: ocr_provider_configs + ocr_instance_configs tables
DELETE FROM app_config 
WHERE key = 'ocr_providers_list'
RETURNING 
  key,
  CASE 
    WHEN value::text LIKE '%K87989264488957%' THEN '⚠️ CONTAINS HARDCODED API KEY'
    ELSE 'OK'
  END as security_check,
  substring(value::text, 1, 150) as value_preview,
  description;

-- Expected: 1 row deleted
-- key: ocr_providers_list
-- security_check: ⚠️ CONTAINS HARDCODED API KEY
-- value: {"providers":[{"apiKey":"K87989264488957",...}]}
-- NOTE: OCR config now managed via dedicated tables (see DynamicOCRConfigService)


-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check remaining AI configs (should be 19 rows: 1 active_provider + 18 provider settings)
SELECT 
  key,
  category,
  is_active,
  CASE 
    WHEN encrypted_value IS NOT NULL THEN '(encrypted)'
    WHEN value IS NOT NULL THEN substring(value::text, 1, 50)
    ELSE 'NULL'
  END as value_preview
FROM app_config 
WHERE category = 'ai' 
  AND is_active = true
ORDER BY key;

-- Expected output:
-- ai.active_provider = 'gemini'
-- ai.providers.gemini.* (6 rows: api_key, enabled, endpoint, max_tokens, model, temperature)
-- ai.providers.openai.* (6 rows)
-- ai.providers.claude.* (6 rows)


-- Check OCR configs (should be 0 rows in app_config)
SELECT 
  key,
  is_active,
  substring(value::text, 1, 100) as value_preview
FROM app_config 
WHERE key LIKE '%ocr%'
ORDER BY key;

-- Expected: 0 rows (all OCR config moved to ocr_provider_configs + ocr_instance_configs)


-- Check total app_config rows
SELECT 
  category,
  COUNT(*) as total_rows,
  COUNT(*) FILTER (WHERE is_active = true) as active_rows,
  COUNT(*) FILTER (WHERE is_active = false) as inactive_rows
FROM app_config
GROUP BY category
ORDER BY category;

-- Expected categories:
-- ai: 19 active (1 active_provider + 18 provider settings)
-- email: ~9 rows (smtp_* configs + email.method.active)
-- security: ~4 rows (auth, audit)
-- database: ~3 rows
-- supabase: ~4 rows
-- webhook: ~2 rows
-- system: ~3 rows
-- ui: ~3 rows


-- ============================================================================
-- ROLLBACK SAFETY
-- ============================================================================

-- If you need to rollback, run:
-- ROLLBACK;

-- To commit changes, run:
COMMIT;

-- ============================================================================
-- POST-CLEANUP ACTIONS
-- ============================================================================

-- 1. Verify AI providers work correctly:
--    - Navigate to: System Admin → AI/ML tab
--    - Check: Gemini provider shows with encrypted API key
--    - Test: CV import with AI extraction

-- 2. Verify OCR providers work correctly:
--    - Navigate to: System Admin → OCR tab
--    - Check: Providers loaded from ocr_provider_configs table
--    - Test: Image-based PDF OCR extraction

-- 3. Verify no code references deleted keys:
--    grep -r "ai_providers_list" src/
--    grep -r "ai.gemini.api_key" src/
--    grep -r "ocr_providers_list" src/

-- ============================================================================
-- SECURITY NOTES
-- ============================================================================

-- ⚠️ This cleanup removes EXPOSED API KEYS from app_config:
-- 1. AI: "AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg" (was in JSON plaintext)
-- 2. OCR: "K87989264488957" (was in JSON plaintext)

-- ✅ New secure storage:
-- 1. AI keys: app_config.encrypted_value column (ai.providers.*.api_key)
-- 2. OCR keys: ocr_instance_configs.credentials column (JSON encrypted)

-- ============================================================================
-- END OF SCRIPT
-- ============================================================================
