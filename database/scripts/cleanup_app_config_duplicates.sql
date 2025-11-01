-- ============================================================================
-- 🧹 CLEANUP: app_config Duplicates & Deprecated Configs
-- ============================================================================
-- Purpose: Remove duplicate and deprecated configuration entries
-- Created: 2025-11-01
-- Run on: Supabase Database (gfsokdunlgahmjdarwaf)
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. AI CONFIGURATION CLEANUP
-- ============================================================================

-- ❌ DELETE: Deprecated ai_providers_list (JSON format)
-- Reason: Migrated to individual rows (ai.providers.*.*)
-- Contains exposed API keys in plaintext JSON
DELETE FROM app_config 
WHERE key = 'ai_providers_list' 
  AND is_active = false;

-- Result: Removes 1 row with deprecated JSON format
-- Impact: No impact - already marked inactive and new format in use

-- ❌ DELETE: Deprecated ai.gemini.api_key 
-- Reason: Migrated to ai.providers.gemini.api_key
DELETE FROM app_config 
WHERE key = 'ai.gemini.api_key' 
  AND is_active = false;

-- Result: Removes 1 row with old naming convention
-- Impact: No impact - new key already exists and active


-- ============================================================================
-- 2. EMAIL/SMTP CONFIGURATION CLEANUP
-- ============================================================================

-- ❌ DELETE: Duplicate gmail_user (use smtp_username instead)
DELETE FROM app_config 
WHERE key = 'gmail_user';

-- Result: Removes duplicate email configuration
-- Keep: smtp_username (standard naming convention)

-- ❌ DELETE: Duplicate gmail_app_password (use smtp_password instead)
DELETE FROM app_config 
WHERE key = 'gmail_app_password';

-- Result: Removes duplicate password configuration
-- Keep: smtp_password (standard naming convention)


-- ============================================================================
-- 3. OCR CONFIGURATION WARNING (Manual Action Required)
-- ============================================================================

-- ⚠️ WARNING: ocr_providers_list contains HARDCODED API KEY
-- Key: K87989264488957 (exposed in plaintext JSON)
-- 
-- MANUAL ACTIONS REQUIRED:
-- 1. Migrate OCR config to ocr_provider_configs table
-- 2. Move API key to ocr_instance_configs.credentials (encrypted)
-- 3. Then DELETE this row:
--    DELETE FROM app_config WHERE key = 'ocr_providers_list';
--
-- DO NOT DELETE NOW - System still using this config
-- Follow OCR migration guide: docs/OCR_MIGRATION_GUIDE.md

SELECT 
  '⚠️ WARNING: OCR config still active with hardcoded API key' as warning,
  key,
  is_active,
  updated_at
FROM app_config 
WHERE key = 'ocr_providers_list';


-- ============================================================================
-- 4. VERIFICATION QUERIES
-- ============================================================================

-- Check AI providers (should only have ai.providers.* format)
SELECT 
  'AI Providers' as category,
  key,
  CASE 
    WHEN encrypted_value IS NOT NULL THEN '(encrypted)'
    ELSE LEFT(value::text, 50) || '...'
  END as value_preview,
  is_active
FROM app_config 
WHERE key LIKE 'ai.%' OR key LIKE 'ai_providers%'
ORDER BY key;

-- Check Email/SMTP configs (should only have smtp_* prefix)
SELECT 
  'Email/SMTP' as category,
  key,
  CASE 
    WHEN key LIKE '%password%' THEN '********'
    ELSE value::text
  END as value_display,
  is_active
FROM app_config 
WHERE key LIKE 'gmail_%' OR key LIKE 'smtp_%'
ORDER BY key;

-- Check OCR configs
SELECT 
  'OCR' as category,
  key,
  LENGTH(value::text) as value_length,
  is_active,
  'Contains hardcoded API key!' as security_warning
FROM app_config 
WHERE key LIKE 'ocr_%';


-- ============================================================================
-- 5. SUMMARY
-- ============================================================================

SELECT 
  '✅ Cleanup completed' as status,
  (SELECT COUNT(*) FROM app_config WHERE key = 'ai_providers_list') as ai_deprecated_remaining,
  (SELECT COUNT(*) FROM app_config WHERE key = 'ai.gemini.api_key') as ai_legacy_remaining,
  (SELECT COUNT(*) FROM app_config WHERE key = 'gmail_user') as gmail_duplicates_remaining,
  (SELECT COUNT(*) FROM app_config WHERE key LIKE 'ai.providers.%') as ai_new_format_count,
  (SELECT COUNT(*) FROM app_config WHERE key LIKE 'smtp_%') as smtp_configs_count;

COMMIT;

-- ============================================================================
-- EXPECTED RESULTS:
-- ============================================================================
-- ✅ ai_providers_list: DELETED (0 remaining)
-- ✅ ai.gemini.api_key: DELETED (0 remaining)  
-- ✅ gmail_user: DELETED (0 remaining)
-- ✅ gmail_app_password: DELETED (0 remaining)
-- ⚠️ ocr_providers_list: STILL ACTIVE (requires manual migration)
-- ✅ ai.providers.*: 18 rows (6 per provider × 3 providers)
-- ✅ smtp_*: 7 rows (complete SMTP config)
-- ============================================================================

-- ROLLBACK; -- Uncomment to test without committing
