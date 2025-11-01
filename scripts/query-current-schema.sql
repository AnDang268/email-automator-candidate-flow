-- ====================================
-- QUERY CURRENT DATABASE SCHEMA
-- ====================================
-- Purpose: Get actual database structure for app_config, ai_mapping_config, OCR tables
-- Usage: Run this in Supabase SQL Editor to see real schema
-- Date: 2025-11-01

-- ============================================================================
-- 1. APP_CONFIG TABLE STRUCTURE
-- ============================================================================
\echo '========================================';
\echo '1. APP_CONFIG TABLE STRUCTURE';
\echo '========================================';

SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'app_config'
ORDER BY ordinal_position;

-- Get all AI-related keys
\echo '';
\echo '--- AI-related app_config keys ---';
SELECT key, category, data_type, is_public, is_active, description
FROM app_config
WHERE key LIKE 'ai%' OR key LIKE '%ai%'
ORDER BY key;

-- Get OCR-related keys
\echo '';
\echo '--- OCR-related app_config keys ---';
SELECT key, category, data_type, is_public, is_active, description
FROM app_config
WHERE key LIKE 'ocr%' OR key LIKE '%ocr%'
ORDER BY key;

-- Get ai_providers_list structure
\echo '';
\echo '--- ai_providers_list content ---';
SELECT key, 
       jsonb_pretty(value::jsonb) as providers_json,
       category, 
       is_active
FROM app_config
WHERE key = 'ai_providers_list';

-- ============================================================================
-- 2. AI_MAPPING_CONFIG TABLE (if exists)
-- ============================================================================
\echo '';
\echo '========================================';
\echo '2. AI_MAPPING_CONFIG TABLE';
\echo '========================================';

SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'ai_mapping_config'
) as table_exists;

-- If table exists, show structure
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ai_mapping_config') THEN
        RAISE NOTICE 'ai_mapping_config table EXISTS - showing structure:';
    ELSE
        RAISE NOTICE 'ai_mapping_config table DOES NOT EXIST';
    END IF;
END $$;

SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'ai_mapping_config'
ORDER BY ordinal_position;

-- Show sample data
\echo '';
\echo '--- ai_mapping_config sample records ---';
SELECT id, field_name, csv_column, is_required, is_active, auto_trigger
FROM ai_mapping_config
LIMIT 10;

-- ============================================================================
-- 3. OCR PROVIDER TABLES
-- ============================================================================
\echo '';
\echo '========================================';
\echo '3. OCR PROVIDER TABLES';
\echo '========================================';

-- Check ocr_providers table
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'ocr_providers'
) as ocr_providers_exists;

-- Check ocr_provider_configs table  
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'ocr_provider_configs'
) as ocr_provider_configs_exists;

-- If ocr_providers exists, show structure
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ocr_providers') THEN
        RAISE NOTICE 'ocr_providers table EXISTS';
    ELSE
        RAISE NOTICE 'ocr_providers table DOES NOT EXIST';
    END IF;
    
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ocr_provider_configs') THEN
        RAISE NOTICE 'ocr_provider_configs table EXISTS';
    ELSE
        RAISE NOTICE 'ocr_provider_configs table DOES NOT EXIST';
    END IF;
END $$;

-- Show ocr_providers structure if exists
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'ocr_providers'
ORDER BY ordinal_position;

-- Show ocr_provider_configs structure if exists
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'ocr_provider_configs'
ORDER BY ordinal_position;

-- Show ocr_providers data if exists
\echo '';
\echo '--- ocr_providers data ---';
SELECT id, provider_name, display_name, is_enabled, is_default, priority
FROM ocr_providers
ORDER BY priority;

-- ============================================================================
-- 4. AI EXTRACTION PROMPTS TABLE
-- ============================================================================
\echo '';
\echo '========================================';
\echo '4. AI_EXTRACTION_PROMPTS TABLE';
\echo '========================================';

SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'ai_extraction_prompts'
) as ai_extraction_prompts_exists;

-- Show structure if exists
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'ai_extraction_prompts'
ORDER BY ordinal_position;

-- Show active prompts
\echo '';
\echo '--- Active AI extraction prompts ---';
SELECT id, field_name, display_name, field_type, is_required, is_active, priority
FROM ai_extraction_prompts
WHERE is_active = true
ORDER BY priority;

-- ============================================================================
-- 5. RLS POLICIES FOR KEY TABLES
-- ============================================================================
\echo '';
\echo '========================================';
\echo '5. RLS POLICIES';
\echo '========================================';

-- app_config policies
\echo '--- app_config RLS policies ---';
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'app_config';

-- ai_mapping_config policies (if exists)
\echo '';
\echo '--- ai_mapping_config RLS policies ---';
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'ai_mapping_config';

-- ocr_providers policies (if exists)
\echo '';
\echo '--- ocr_providers RLS policies ---';
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'ocr_providers';

-- ============================================================================
-- 6. MIGRATION HISTORY
-- ============================================================================
\echo '';
\echo '========================================';
\echo '6. APPLIED MIGRATIONS';
\echo '========================================';

-- Show last 20 migrations
SELECT version, name, statements, executed_at
FROM supabase_migrations.schema_migrations
ORDER BY executed_at DESC
LIMIT 20;

-- ============================================================================
-- 7. SUMMARY REPORT
-- ============================================================================
\echo '';
\echo '========================================';
\echo '7. SUMMARY REPORT';
\echo '========================================';

DO $$
DECLARE
    app_config_count INT;
    ai_mapping_count INT;
    ocr_providers_count INT;
    ai_prompts_count INT;
    active_providers TEXT;
BEGIN
    -- Count records
    SELECT COUNT(*) INTO app_config_count FROM app_config WHERE key LIKE 'ai%' OR key LIKE 'ocr%';
    
    SELECT COUNT(*) INTO ai_mapping_count 
    FROM ai_mapping_config 
    WHERE EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ai_mapping_config');
    
    SELECT COUNT(*) INTO ocr_providers_count 
    FROM ocr_providers 
    WHERE EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ocr_providers');
    
    SELECT COUNT(*) INTO ai_prompts_count 
    FROM ai_extraction_prompts 
    WHERE EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ai_extraction_prompts');
    
    -- Get active AI provider
    SELECT value INTO active_providers 
    FROM app_config 
    WHERE key = 'ai.active_provider';
    
    -- Print summary
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'DATABASE SCHEMA SUMMARY';
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'AI/OCR config keys in app_config: %', app_config_count;
    RAISE NOTICE 'ai_mapping_config records: %', COALESCE(ai_mapping_count, 0);
    RAISE NOTICE 'ocr_providers records: %', COALESCE(ocr_providers_count, 0);
    RAISE NOTICE 'ai_extraction_prompts records: %', COALESCE(ai_prompts_count, 0);
    RAISE NOTICE 'Active AI provider: %', COALESCE(active_providers, 'NOT SET');
    RAISE NOTICE '==========================================';
END $$;
