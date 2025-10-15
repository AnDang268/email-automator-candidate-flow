-- Check Gemini AI configuration in database
SELECT 
  key,
  value,
  description,
  updated_at
FROM app_config 
WHERE key LIKE 'ai.gemini%' 
   OR key = 'ai.active_provider'
ORDER BY key;

-- Expected results:
-- ai.active_provider    | "gemini"
-- ai.gemini.api_key     | "AIzaSyCyVP6aC..."
-- ai.gemini.enabled     | "true"
-- ai.gemini.model       | "gemini-2.5-flash"
