-- ================================================================
-- Add OCR.space API Key to Database
-- ================================================================
-- Run this in Supabase SQL Editor

UPDATE app_config
SET value = jsonb_set(
  value,
  '{providers}',
  (
    SELECT jsonb_agg(
      CASE 
        -- Update OCR.space with API key and enable it
        WHEN provider->>'id' IN ('ocr_space', 'ocrspace') THEN
          jsonb_set(
            jsonb_set(
              jsonb_set(
                provider, 
                '{config,apiKey}', 
                '"K87989264488957"'
              ),
              '{enabled}', 
              'true'
            ),
            '{is_default}',
            'false'  -- Tesseract remains default
          )
        -- Keep Tesseract as default and enabled
        WHEN provider->>'id' = 'tesseract' THEN
          jsonb_set(
            jsonb_set(provider, '{enabled}', 'true'),
            '{is_default}', 'true'
          )
        -- Disable Google Vision (no API key)
        WHEN provider->>'id' IN ('google_vision', 'google-vision') THEN
          jsonb_set(provider, '{enabled}', 'false')
        ELSE provider
      END
    )
    FROM jsonb_array_elements(value->'providers') AS provider
  )
)
WHERE key = 'ocr_providers_list';

-- ================================================================
-- Verify the update
-- ================================================================
SELECT 
  provider->>'id' as id,
  provider->>'display_name' as name,
  provider->>'enabled' as enabled,
  provider->>'is_default' as is_default,
  provider->'config'->>'apiKey' as api_key_preview
FROM app_config, 
     jsonb_array_elements(value->'providers') as provider
WHERE key = 'ocr_providers_list'
ORDER BY (provider->>'priority')::int;

-- ================================================================
-- Expected Result:
-- ================================================================
-- id          | name                    | enabled | is_default | api_key_preview
-- ------------|-------------------------|---------|------------|------------------
-- tesseract   | Tesseract.js            | true    | true       | (null)
-- ocr_space   | OCR.space API           | true    | false      | K87989264488957
-- google_vision| Google Cloud Vision    | false   | false      | (empty)
-- ================================================================
