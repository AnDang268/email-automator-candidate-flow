-- Migration: Fix CV import performance and storage issues
-- Purpose: Add performance configs and fix bucket configuration
-- Date: 2025-11-09

-- =====================================
-- 1. PERFORMANCE OPTIMIZATION CONFIGS
-- =====================================

-- Add performance config for AI extraction
INSERT INTO public.app_config (key, value, description, category, is_active, created_at, updated_at)
VALUES (
  'ai.extraction.fuzzy_validation_enabled',
  'true',
  'Enable/disable fuzzy validation for AI extraction (set to false for faster imports)',
  'ai',
  true,
  now(),
  now()
),
(
  'ai.extraction.timeout_seconds',
  '30',
  'Timeout for AI extraction requests in seconds',
  'ai',
  true,
  now(),
  now()
),
(
  'ai.extraction.batch_mode',
  'true',
  'Use batch extraction mode for better performance',
  'ai',
  true,
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = now();

-- =====================================
-- 2. CV STORAGE CONFIGURATION
-- =====================================

-- Insert cv_storage.mode config if not exists
INSERT INTO public.app_config (key, value, description, category, is_active, created_at, updated_at)
VALUES (
  'cv_storage.mode',
  'SUPABASE_STORAGE',
  'CV storage mode: EXTERNAL_URL or SUPABASE_STORAGE',
  'cv_storage',
  true,
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Insert other cv_storage related configs
INSERT INTO public.app_config (key, value, description, category, is_active, created_at, updated_at)
VALUES (
  'cv_storage.base_url',
  '',
  'Base URL for external CV storage (only used when mode is EXTERNAL_URL)',
  'cv_storage',
  true,
  now(),
  now()
),
(
  'cv_storage.bucket_name',
  'candidate-files',
  'Supabase storage bucket name for CV files',
  'cv_storage',
  true,
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- =====================================
-- 3. VERIFY STORAGE BUCKET EXISTS
-- =====================================

-- Note: This query will check if candidate-files bucket exists
-- If it doesn't exist, user needs to create it manually in Supabase dashboard
-- Storage buckets cannot be created via SQL migrations

-- Check if bucket exists (for reference - this is read-only)
-- SELECT name FROM storage.buckets WHERE name = 'candidate-files';

-- =====================================
-- 4. VERIFICATION QUERIES
-- =====================================

-- Verify all configs were created
DO $$
BEGIN
  RAISE NOTICE 'Checking config insertions...';
  
  -- Check AI configs
  IF EXISTS (SELECT 1 FROM app_config WHERE key = 'ai.extraction.fuzzy_validation_enabled') THEN
    RAISE NOTICE '✅ ai.extraction.fuzzy_validation_enabled config exists';
  ELSE
    RAISE WARNING '❌ ai.extraction.fuzzy_validation_enabled config missing';
  END IF;
  
  -- Check storage configs
  IF EXISTS (SELECT 1 FROM app_config WHERE key = 'cv_storage.mode') THEN
    RAISE NOTICE '✅ cv_storage.mode config exists';
  ELSE
    RAISE WARNING '❌ cv_storage.mode config missing';
  END IF;
  
  IF EXISTS (SELECT 1 FROM app_config WHERE key = 'cv_storage.bucket_name') THEN
    RAISE NOTICE '✅ cv_storage.bucket_name config exists';
  ELSE
    RAISE WARNING '❌ cv_storage.bucket_name config missing';
  END IF;
  
END $$;