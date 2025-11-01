-- Run this in Supabase SQL Editor to execute the AI providers migration
-- URL: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql

-- Step 1: Execute the migration function
\i supabase/migrations/20251101000000_simplify_ai_providers_config.sql

-- Step 2: Verify results
SELECT 
  key, 
  value,
  CASE 
    WHEN encrypted_value IS NOT NULL THEN '***encrypted***' 
    ELSE NULL 
  END as encrypted_value,
  is_encrypted,
  is_active,
  description
FROM app_config
WHERE key LIKE 'ai.providers.%'
ORDER BY key;

-- Step 3: Check the view
SELECT * FROM ai_providers_config
ORDER BY provider_id, setting;

-- Step 4: Verify old keys are marked inactive
SELECT key, is_active, description
FROM app_config
WHERE key IN ('ai_providers_list', 'ai.gemini.api_key', 'ai.gemini.enabled')
ORDER BY key;
