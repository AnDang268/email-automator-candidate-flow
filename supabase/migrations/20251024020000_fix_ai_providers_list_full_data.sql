-- Fix AI Providers List: Update with full 9 providers including all required fields
-- This migration ensures the database has complete provider data with endpoint, description, etc.

UPDATE app_config
SET
  value = '[
    {
      "id": "gemini-2.5-flash",
      "name": "Gemini 2.5 Flash",
      "provider": "google",
      "model": "gemini-2.5-flash",
      "apiKey": "",
      "enabled": false,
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
      "description": "Google Gemini 1.5 Pro - Advanced reasoning and analysis",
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
      "id": "gemini-1.5-flash",
      "name": "Gemini 1.5 Flash",
      "provider": "google",
      "model": "gemini-1.5-flash",
      "apiKey": "",
      "enabled": false,
      "description": "Google Gemini 1.5 Flash - Balanced speed and capability",
      "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 0.075,
        "output": 0.3,
        "per": 1000000
      }
    },
    {
      "id": "gpt-4o",
      "name": "GPT-4o",
      "provider": "openai",
      "model": "gpt-4o",
      "apiKey": "",
      "enabled": false,
      "description": "OpenAI GPT-4 Omni - Most capable GPT-4 model",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 2.5,
        "output": 10.0,
        "per": 1000000
      }
    },
    {
      "id": "gpt-4o-mini",
      "name": "GPT-4o Mini",
      "provider": "openai",
      "model": "gpt-4o-mini",
      "apiKey": "",
      "enabled": false,
      "description": "OpenAI GPT-4o Mini - Fast and affordable",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "maxTokens": 16384,
      "temperature": 0.7,
      "pricing": {
        "input": 0.15,
        "output": 0.6,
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
      "description": "OpenAI GPT-3.5 Turbo - Cost-effective for simple tasks",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 0.5,
        "output": 1.5,
        "per": 1000000
      }
    },
    {
      "id": "claude-3-5-sonnet",
      "name": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "model": "claude-3-5-sonnet-20241022",
      "apiKey": "",
      "enabled": false,
      "description": "Anthropic Claude 3.5 Sonnet - Best for analysis and coding",
      "endpoint": "https://api.anthropic.com/v1/messages",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 3.0,
        "output": 15.0,
        "per": 1000000
      }
    },
    {
      "id": "claude-3-5-haiku",
      "name": "Claude 3.5 Haiku",
      "provider": "anthropic",
      "model": "claude-3-5-haiku-20241022",
      "apiKey": "",
      "enabled": false,
      "description": "Anthropic Claude 3.5 Haiku - Fast and affordable",
      "endpoint": "https://api.anthropic.com/v1/messages",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 0.8,
        "output": 4.0,
        "per": 1000000
      }
    },
    {
      "id": "claude-3-opus",
      "name": "Claude 3 Opus",
      "provider": "anthropic",
      "model": "claude-3-opus-20240229",
      "apiKey": "",
      "enabled": false,
      "description": "Anthropic Claude 3 Opus - Most powerful Claude model",
      "endpoint": "https://api.anthropic.com/v1/messages",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 15.0,
        "output": 75.0,
        "per": 1000000
      }
    }
  ]'::jsonb,
  description = 'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
  is_active = true,
  updated_at = now()
WHERE key = 'ai_providers_list';

-- Ensure the record exists (in case it was deleted)
INSERT INTO app_config (key, value, category, data_type, description, is_public, is_encrypted, is_active)
SELECT
  'ai_providers_list',
  '[
    {
      "id": "gemini-2.5-flash",
      "name": "Gemini 2.5 Flash",
      "provider": "google",
      "model": "gemini-2.5-flash",
      "apiKey": "",
      "enabled": false,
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
      "description": "Google Gemini 1.5 Pro - Advanced reasoning and analysis",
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
      "id": "gemini-1.5-flash",
      "name": "Gemini 1.5 Flash",
      "provider": "google",
      "model": "gemini-1.5-flash",
      "apiKey": "",
      "enabled": false,
      "description": "Google Gemini 1.5 Flash - Balanced speed and capability",
      "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 0.075,
        "output": 0.3,
        "per": 1000000
      }
    },
    {
      "id": "gpt-4o",
      "name": "GPT-4o",
      "provider": "openai",
      "model": "gpt-4o",
      "apiKey": "",
      "enabled": false,
      "description": "OpenAI GPT-4 Omni - Most capable GPT-4 model",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 2.5,
        "output": 10.0,
        "per": 1000000
      }
    },
    {
      "id": "gpt-4o-mini",
      "name": "GPT-4o Mini",
      "provider": "openai",
      "model": "gpt-4o-mini",
      "apiKey": "",
      "enabled": false,
      "description": "OpenAI GPT-4o Mini - Fast and affordable",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "maxTokens": 16384,
      "temperature": 0.7,
      "pricing": {
        "input": 0.15,
        "output": 0.6,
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
      "description": "OpenAI GPT-3.5 Turbo - Cost-effective for simple tasks",
      "endpoint": "https://api.openai.com/v1/chat/completions",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 0.5,
        "output": 1.5,
        "per": 1000000
      }
    },
    {
      "id": "claude-3-5-sonnet",
      "name": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "model": "claude-3-5-sonnet-20241022",
      "apiKey": "",
      "enabled": false,
      "description": "Anthropic Claude 3.5 Sonnet - Best for analysis and coding",
      "endpoint": "https://api.anthropic.com/v1/messages",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 3.0,
        "output": 15.0,
        "per": 1000000
      }
    },
    {
      "id": "claude-3-5-haiku",
      "name": "Claude 3.5 Haiku",
      "provider": "anthropic",
      "model": "claude-3-5-haiku-20241022",
      "apiKey": "",
      "enabled": false,
      "description": "Anthropic Claude 3.5 Haiku - Fast and affordable",
      "endpoint": "https://api.anthropic.com/v1/messages",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 0.8,
        "output": 4.0,
        "per": 1000000
      }
    },
    {
      "id": "claude-3-opus",
      "name": "Claude 3 Opus",
      "provider": "anthropic",
      "model": "claude-3-opus-20240229",
      "apiKey": "",
      "enabled": false,
      "description": "Anthropic Claude 3 Opus - Most powerful Claude model",
      "endpoint": "https://api.anthropic.com/v1/messages",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 15.0,
        "output": 75.0,
        "per": 1000000
      }
    }
  ]'::jsonb,
  'ai',
  'json',
  'AI Providers List - Multiple providers ready to use. Just add API key and enable.',
  false,
  false,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM app_config WHERE key = 'ai_providers_list'
);
