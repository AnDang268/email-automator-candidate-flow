-- Fix AI Providers Configuration - Individual Rows Instead of JSON
-- Replace complex ai_providers_list JSON with simple individual provider configs

-- Step 1: Remove existing ai_providers_list (JSON format)
DELETE FROM app_config WHERE key = 'ai_providers_list';

-- Step 2: Insert individual AI provider configurations (one row per setting)
-- Format: ai.{provider}.{setting}

-- Gemini AI Provider
INSERT INTO app_config (key, value, category, description, updated_at) VALUES
('ai.gemini.enabled', 'true', 'ai', 'Enable/disable Gemini AI provider', NOW()),
('ai.gemini.api_key', '', 'ai', 'Gemini API key', NOW()),
('ai.gemini.model', 'gemini-1.5-flash', 'ai', 'Gemini model to use', NOW()),
('ai.gemini.temperature', '0.7', 'ai', 'Gemini temperature setting', NOW()),
('ai.gemini.max_tokens', '4096', 'ai', 'Gemini max tokens', NOW()),
('ai.gemini.timeout_ms', '30000', 'ai', 'Gemini request timeout', NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- OpenAI Provider
INSERT INTO app_config (key, value, category, description, updated_at) VALUES
('ai.openai.enabled', 'false', 'ai', 'Enable/disable OpenAI provider', NOW()),
('ai.openai.api_key', '', 'ai', 'OpenAI API key', NOW()),
('ai.openai.model', 'gpt-4o-mini', 'ai', 'OpenAI model to use', NOW()),
('ai.openai.temperature', '0.7', 'ai', 'OpenAI temperature setting', NOW()),
('ai.openai.max_tokens', '4096', 'ai', 'OpenAI max tokens', NOW()),
('ai.openai.timeout_ms', '30000', 'ai', 'OpenAI request timeout', NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- Claude Provider
INSERT INTO app_config (key, value, category, description, updated_at) VALUES
('ai.claude.enabled', 'false', 'ai', 'Enable/disable Claude provider', NOW()),
('ai.claude.api_key', '', 'ai', 'Claude API key', NOW()),
('ai.claude.model', 'claude-3-haiku-20240307', 'ai', 'Claude model to use', NOW()),
('ai.claude.temperature', '0.7', 'ai', 'Claude temperature setting', NOW()),
('ai.claude.max_tokens', '4096', 'ai', 'Claude max tokens', NOW()),
('ai.claude.timeout_ms', '30000', 'ai', 'Claude request timeout', NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- Step 3: Set active provider
INSERT INTO app_config (key, value, category, description, updated_at) VALUES
('ai.active_provider', 'gemini', 'ai', 'Currently active AI provider', NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- Step 4: Verify the data
SELECT 
  key, 
  value, 
  category,
  description
FROM app_config 
WHERE category = 'ai' 
  AND key LIKE 'ai.%'
ORDER BY key;

-- Expected output should show:
-- ai.active_provider = gemini
-- ai.claude.* (6 rows)
-- ai.gemini.* (6 rows)  
-- ai.openai.* (6 rows)
-- Total: 19 rows for AI configuration