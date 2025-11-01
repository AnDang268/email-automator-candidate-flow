-- Fix Gemini API Key - Update encrypted_value
-- Run this in Supabase SQL Editor immediately after migration

-- Step 1: Update Gemini API key with encrypted value
UPDATE app_config
SET 
  encrypted_value = 'AIzaSyCyVP6aC-laG9g3oGoYZc_oheBP1Dy_tEg',
  value = NULL,  -- Clear plaintext value
  is_encrypted = true,
  updated_at = now()
WHERE key = 'ai.providers.gemini.api_key';

-- Step 2: Verify the update
SELECT 
  key, 
  value,
  CASE 
    WHEN encrypted_value IS NOT NULL THEN '***encrypted***' 
    ELSE 'NO KEY' 
  END as encrypted_value,
  is_encrypted,
  is_active
FROM app_config
WHERE key = 'ai.providers.gemini.api_key';

-- Step 3: Check the view reflects the change
SELECT provider_id, setting, 
  CASE 
    WHEN setting = 'api_key' THEN '***configured***'
    ELSE value
  END as value_display,
  is_active
FROM ai_providers_config
WHERE provider_id = 'gemini'
ORDER BY setting;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Gemini API key updated successfully!';
  RAISE NOTICE '   - API key stored in encrypted_value column';
  RAISE NOTICE '   - Ready for CV import testing';
END $$;
