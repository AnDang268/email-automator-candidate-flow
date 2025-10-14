-- Quick fix: Disable OCR.space, enable only Tesseract.js
-- Run this in Supabase SQL Editor

UPDATE app_config
SET value = jsonb_set(
  value,
  '{providers}',
  (
    SELECT jsonb_agg(
      CASE 
        WHEN provider->>'id' IN ('ocr_space', 'google_vision') THEN
          jsonb_set(provider, '{enabled}', 'false')
        WHEN provider->>'id' = 'tesseract' THEN
          jsonb_set(
            jsonb_set(provider, '{enabled}', 'true'),
            '{is_default}', 'true'
          )
        ELSE provider
      END
    )
    FROM jsonb_array_elements(value->'providers') AS provider
  )
)
WHERE key = 'ocr_providers_list';

-- Verify
SELECT 
  provider->>'id' as id,
  provider->>'display_name' as name,
  provider->>'enabled' as enabled,
  provider->>'is_default' as is_default
FROM app_config, 
     jsonb_array_elements(value->'providers') as provider
WHERE key = 'ocr_providers_list';
