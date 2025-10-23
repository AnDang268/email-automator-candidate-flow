-- Fix AI Provider loading issue by ensuring both formats exist
-- This will create the missing ai_providers_list JSON format from individual configs

-- First check current state
SELECT 'BEFORE FIX - Current AI configs:' as status;
SELECT key, 
       CASE 
         WHEN LENGTH(value) > 100 THEN LEFT(value, 100) || '...' 
         ELSE value 
       END as value_preview,
       description
FROM app_config 
WHERE key LIKE 'ai%' OR key = 'ai_providers_list'
ORDER BY key;

-- Ensure individual configs exist first
INSERT INTO app_config (key, value, description, created_at, updated_at) VALUES
('ai.active_provider', 'gemini-2.5-flash', 'Currently active AI provider', NOW(), NOW()),
('ai.gemini.enabled', 'true', 'Enable Gemini AI provider', NOW(), NOW()),
('ai.gemini.api_key', '', 'Gemini API key (set in environment)', NOW(), NOW()),
('ai.gemini.model', 'gemini-2.5-flash', 'Default Gemini model', NOW(), NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Create the complete JSON providers list for AIProviderManager
INSERT INTO app_config (key, value, description, category, data_type, is_public, is_encrypted, is_active, created_at, updated_at) VALUES
('ai_providers_list', 
'[
  {
    "id": "gemini-2.5-flash",
    "name": "Gemini 2.5 Flash",
    "provider": "google", 
    "model": "gemini-2.5-flash",
    "apiKey": "",
    "enabled": true,
    "description": "Google Gemini 2.5 Flash - Fast and cost-effective",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    "maxTokens": 8192,
    "temperature": 0.7,
    "pricing": {
      "input": 0.075,
      "output": 0.3,
      "per": 1000000
    }
  },
  {
    "id": "gemini-1.5-pro", 
    "name": "Gemini 1.5 Pro",
    "provider": "google",
    "model": "gemini-1.5-pro", 
    "apiKey": "",
    "enabled": false,
    "description": "Google Gemini 1.5 Pro - Advanced reasoning",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
    "maxTokens": 8192,
    "temperature": 0.7,
    "pricing": {
      "input": 1.25,
      "output": 5.0,
      "per": 1000000
    }
  },
  {
    "id": "gpt-3.5-turbo",
    "name": "GPT-3.5 Turbo",
    "provider": "openai",
    "model": "gpt-3.5-turbo",
    "apiKey": "",
    "enabled": false,
    "description": "OpenAI GPT-3.5 Turbo - Cost-effective",
    "endpoint": "https://api.openai.com/v1/chat/completions",
    "maxTokens": 4096,
    "temperature": 0.7,
    "pricing": {
      "input": 0.5,
      "output": 1.5,
      "per": 1000000
    }
  }
]',
'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
'ai_config',
'json',
false,
false, 
true,
NOW(),
NOW()
)
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Verify results
SELECT 'AFTER FIX - Updated AI configs:' as status;
SELECT key,
       CASE 
         WHEN key = 'ai_providers_list' THEN 'JSON with ' || (LENGTH(value) - LENGTH(REPLACE(value, '"id":', ''))) || ' providers'
         ELSE value 
       END as value_info,
       description
FROM app_config 
WHERE key LIKE 'ai%' OR key = 'ai_providers_list'
ORDER BY key;

-- Test JSON validity
SELECT 
  CASE 
    WHEN value::json IS NOT NULL THEN '✅ Valid JSON'
    ELSE '❌ Invalid JSON'
  END as json_status
FROM app_config 
WHERE key = 'ai_providers_list';

SELECT 'Fix completed! AI Provider Manager should now load providers correctly.' as result;