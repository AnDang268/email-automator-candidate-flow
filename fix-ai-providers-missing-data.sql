-- Fix missing AI configuration in app_config
-- This addresses the AI Provider loading issue

-- Insert essential AI configuration if missing
INSERT INTO app_config (key, value, description, created_at, updated_at) 
VALUES 
-- Core AI settings
('ai.gemini.enabled', 'true', 'Enable/disable Gemini AI provider', NOW(), NOW()),
('ai.active_provider', 'gemini-2.5-flash', 'Currently active AI provider', NOW(), NOW()),
('ai.gemini.api_key', '', 'Gemini API key - set via UI', NOW(), NOW()),

-- AI Providers List (JSON format)
('ai_providers_list', '[
  {
    "id": "gemini-2.5-flash",
    "name": "Google Gemini 2.5 Flash", 
    "provider": "google",
    "model": "gemini-2.5-flash",
    "enabled": true,
    "apiKey": "",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    "temperature": 0.7,
    "maxTokens": 8192,
    "description": "Google Gemini 2.5 Flash - Fast and cost-effective"
  },
  {
    "id": "gemini-1.5-flash",
    "name": "Google Gemini 1.5 Flash",
    "provider": "google", 
    "model": "gemini-1.5-flash",
    "enabled": false,
    "apiKey": "",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
    "temperature": 0.7,
    "maxTokens": 8192,
    "description": "Google Gemini 1.5 Flash - Previous generation"
  },
  {
    "id": "openai-gpt35",
    "name": "OpenAI GPT-3.5 Turbo",
    "provider": "openai",
    "model": "gpt-3.5-turbo", 
    "enabled": false,
    "apiKey": "",
    "endpoint": "https://api.openai.com/v1/chat/completions",
    "temperature": 0.7,
    "maxTokens": 4096,
    "description": "OpenAI GPT-3.5 Turbo - Cost effective"
  },
  {
    "id": "openai-gpt4",
    "name": "OpenAI GPT-4",
    "provider": "openai",
    "model": "gpt-4",
    "enabled": false,
    "apiKey": "",
    "endpoint": "https://api.openai.com/v1/chat/completions", 
    "temperature": 0.7,
    "maxTokens": 8192,
    "description": "OpenAI GPT-4 - Highest quality"
  }
]', 'Complete AI providers configuration list', NOW(), NOW()),

-- AI Config source selector
('ai.config_source', 'individual', 'AI config source: individual or json', NOW(), NOW())

ON CONFLICT (key) DO NOTHING;

-- Update existing null values to proper defaults
UPDATE app_config 
SET value = 'true' 
WHERE key = 'ai.gemini.enabled' AND (value IS NULL OR value = '');

UPDATE app_config 
SET value = 'gemini-2.5-flash' 
WHERE key = 'ai.active_provider' AND (value IS NULL OR value = '');

UPDATE app_config 
SET value = 'individual' 
WHERE key = 'ai.config_source' AND (value IS NULL OR value = '');

-- Verify the fix
SELECT key, 
       CASE 
         WHEN key = 'ai_providers_list' THEN LEFT(value::text, 100) || '...' 
         ELSE value::text 
       END as value,
       created_at
FROM app_config 
WHERE key IN (
  'ai.gemini.enabled', 
  'ai.active_provider', 
  'ai.gemini.api_key',
  'ai_providers_list',
  'ai.config_source'
)
ORDER BY key;