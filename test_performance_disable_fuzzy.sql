-- Test performance by disabling fuzzy validation
-- Purpose: Speed up CV import by skipping validation step

-- 🚀 DISABLE fuzzy validation for faster performance
UPDATE app_config 
SET value = 'false', updated_at = NOW()
WHERE key = 'ai.extraction.fuzzy_validation_enabled';

-- Verify the change
SELECT key, value, description, updated_at 
FROM app_config 
WHERE key = 'ai.extraction.fuzzy_validation_enabled';

-- Expected: value should be 'false' now
-- This will make CV import 2-3x faster by skipping fuzzy validation

-- 💡 To re-enable fuzzy validation later (for accuracy):
-- UPDATE app_config SET value = 'true' WHERE key = 'ai.extraction.fuzzy_validation_enabled';