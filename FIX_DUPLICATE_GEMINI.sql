-- FIX: Remove duplicate gemini-2.0 provider
-- Run this in Supabase SQL Editor

-- Check duplicate before deletion
SELECT id, name, model, enabled, is_active 
FROM ai_providers 
WHERE id IN ('gemini', '1082262622429')
ORDER BY id;

-- Delete the duplicate (ID: 1082262622429)
-- Keep the original 'gemini' provider
DELETE FROM ai_providers 
WHERE id = '1082262622429';

-- Verify after deletion
SELECT id, name, model, enabled, is_active 
FROM ai_providers 
ORDER BY priority, id;

-- Expected result: Only 3 providers remain (gemini, openai, claude)
