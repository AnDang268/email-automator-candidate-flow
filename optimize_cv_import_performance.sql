-- Performance optimization for CV import
-- Purpose: Improve CV import speed and reduce fuzzy validation strictness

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

-- Check configs
SELECT key, value, category FROM app_config WHERE key LIKE 'ai.extraction.%';