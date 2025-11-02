-- Check Gemini AI Configuration
-- Run this in Supabase SQL Editor

-- 1. Check if ai.providers.gemini configs exist
SELECT 
    key,
    value,
    encrypted_value IS NOT NULL as has_encrypted_value,
    is_active,
    created_at
FROM app_config
WHERE key LIKE 'ai.providers.gemini%'
ORDER BY key;

-- 2. Check active AI provider
SELECT 
    key,
    value as active_provider,
    is_active
FROM app_config
WHERE key = 'ai.active_provider';

-- Expected Output:
-- ai.providers.gemini.enabled      | "true"
-- ai.providers.gemini.apiKey       | (encrypted)
-- ai.providers.gemini.model        | "gemini-2.0-flash-exp"
-- ai.providers.gemini.temperature  | "0.7"
-- ai.providers.gemini.maxTokens    | "4096"
-- ai.active_provider               | "gemini"
