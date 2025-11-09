-- Fix missing cv_storage.mode config and HR contacts issues
-- Purpose: Add missing config records and fix database issues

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

-- Insert other cv_storage related configs if needed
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

-- Verify configs were inserted
SELECT key, value, category FROM app_config WHERE key LIKE 'cv_storage.%';