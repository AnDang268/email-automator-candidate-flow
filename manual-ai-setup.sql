-- =========================================================
-- MANUAL AI PROVIDERS SETUP (Due to RLS Policy Issue)
-- =========================================================
-- Run this in Supabase SQL Editor to setup AI providers

-- 1. Insert AI providers list with default configuration
INSERT INTO app_config (key, value, description, data_type, is_public, is_encrypted, is_active) 
VALUES (
  'ai_providers_list',
  '[
    {
      "id": "gemini-1.5-flash",
      "name": "Google Gemini 1.5 Flash",
      "provider": "google",
      "model": "gemini-1.5-flash-latest",
      "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent",
      "apiKey": "",
      "enabled": false,
      "temperature": 0.7,
      "maxTokens": 8192,
      "description": "Fast and efficient for most tasks"
    },
    {
      "id": "gemini-1.5-pro",
      "name": "Google Gemini 1.5 Pro",
      "provider": "google", 
      "model": "gemini-1.5-pro-latest",
      "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent",
      "apiKey": "",
      "enabled": false,
      "temperature": 0.7,
      "maxTokens": 8192,
      "description": "Most capable model for complex tasks"
    },
    {
      "id": "gemini-1.5-flash-8b",
      "name": "Gemini 1.5 Flash 8B",
      "provider": "google",
      "model": "gemini-1.5-flash-8b-latest", 
      "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-8b-latest:generateContent",
      "apiKey": "",
      "enabled": false,
      "temperature": 0.7,
      "maxTokens": 8192,
      "description": "Lightweight model for simple tasks"
    },
    {
      "id": "gpt-4o-mini",
      "name": "GPT-4O Mini",
      "provider": "openai",
      "model": "gpt-4o-mini",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "apiKey": "",
      "enabled": false,
      "temperature": 0.7,
      "maxTokens": 4096,
      "description": "Cost-effective OpenAI model"
    },
    {
      "id": "claude-3.5-sonnet",
      "name": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "model": "claude-3-5-sonnet-20241022",
      "endpoint": "https://api.anthropic.com/v1/messages", 
      "apiKey": "",
      "enabled": false,
      "temperature": 0.7,
      "maxTokens": 4096,
      "description": "Anthropic Claude 3.5 Sonnet"
    }
  ]',
  'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
  'json',
  false,
  false,
  true
) ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- 2. Set active provider (initially none - user must configure)
INSERT INTO app_config (key, value, description, data_type, is_public, is_encrypted, is_active)
VALUES (
  'ai.active_provider',
  '',
  'Currently active AI provider ID',
  'string',
  false,
  false,
  true
) ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- 3. Legacy Gemini config (for backward compatibility)
INSERT INTO app_config (key, value, description, data_type, is_public, is_encrypted, is_active)
VALUES 
  ('ai.gemini.enabled', 'false', 'Enable Gemini AI processing', 'boolean', false, false, true),
  ('ai.gemini.api_key', '', 'Gemini API Key', 'string', false, true, true),
  ('ai.gemini.model', 'gemini-1.5-flash-latest', 'Gemini model to use', 'string', false, false, true)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- 4. Verify insertion
SELECT 
  key, 
  CASE 
    WHEN key LIKE '%api_key%' AND value != '' THEN LEFT(value, 15) || '...'
    WHEN data_type = 'json' THEN 'JSON (' || LENGTH(value) || ' chars)'
    ELSE value 
  END as display_value,
  description,
  is_active
FROM app_config 
WHERE key LIKE 'ai%' 
ORDER BY key;