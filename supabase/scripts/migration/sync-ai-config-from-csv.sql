-- Comprehensive AI Configuration Sync & Fix
-- Based on app_config_rows.csv analysis

-- 1. Fix active provider (should be provider name, not model ID)
UPDATE app_config 
SET value = 'gemini', updated_at = NOW()
WHERE key = 'ai.active_provider';

-- 2. Clean up legacy configs (marked as inactive but cluttering)
DELETE FROM app_config 
WHERE key LIKE 'ai.legacy.%';

-- 3. Add missing OpenAI and Claude individual configs for consistency
-- (Currently only Gemini has ai.{provider}.* format)

-- OpenAI configs
INSERT INTO app_config (key, value, category, description, is_active, created_at, updated_at) VALUES
('ai.openai.enabled', 'false', 'ai', 'OpenAI provider enabled status', true, NOW(), NOW()),
('ai.openai.api_key', '', 'ai', 'OpenAI API key', true, NOW(), NOW()),
('ai.openai.model', 'gpt-4o-mini', 'ai', 'OpenAI model to use', true, NOW(), NOW()),
('ai.openai.endpoint', 'https://api.openai.com/v1/chat/completions', 'ai', 'OpenAI API endpoint', true, NOW(), NOW()),
('ai.openai.max_tokens', '4096', 'ai', 'OpenAI max tokens', true, NOW(), NOW()),
('ai.openai.temperature', '0.7', 'ai', 'OpenAI temperature setting', true, NOW(), NOW()),
('ai.openai.timeout_ms', '30000', 'ai', 'OpenAI request timeout', true, NOW(), NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- Claude configs  
INSERT INTO app_config (key, value, category, description, is_active, created_at, updated_at) VALUES
('ai.claude.enabled', 'false', 'ai', 'Claude provider enabled status', true, NOW(), NOW()),
('ai.claude.api_key', '', 'ai', 'Claude API key', true, NOW(), NOW()),
('ai.claude.model', 'claude-3-5-haiku-20241022', 'ai', 'Claude model to use', true, NOW(), NOW()),
('ai.claude.endpoint', 'https://api.anthropic.com/v1/messages', 'ai', 'Claude API endpoint', true, NOW(), NOW()),
('ai.claude.max_tokens', '8192', 'ai', 'Claude max tokens', true, NOW(), NOW()),
('ai.claude.temperature', '0.7', 'ai', 'Claude temperature setting', true, NOW(), NOW()),
('ai.claude.timeout_ms', '30000', 'ai', 'Claude request timeout', true, NOW(), NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- 4. Verify the sync
SELECT 
  '=== ACTIVE PROVIDER ===' as section,
  key,
  value,
  CASE 
    WHEN value IN ('gemini', 'openai', 'claude') THEN '✅ CORRECT'
    ELSE '❌ SHOULD BE PROVIDER NAME'
  END as status
FROM app_config 
WHERE key = 'ai.active_provider'

UNION ALL

SELECT 
  '=== ENABLED PROVIDERS ===' as section,
  key,
  value,
  CASE 
    WHEN value = 'true' THEN '✅ ENABLED'
    WHEN value = 'TRUE' THEN '✅ ENABLED' 
    ELSE '⚪ DISABLED'
  END as status
FROM app_config 
WHERE key LIKE 'ai.%.enabled'
ORDER BY section, key;

-- Expected result after fix:
-- ai.active_provider = 'gemini' ✅
-- ai.gemini.enabled = 'TRUE' ✅ 
-- ai.openai.enabled = 'false' ✅
-- ai.claude.enabled = 'false' ✅