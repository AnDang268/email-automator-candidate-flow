-- =====================================================
-- Seed Default AI Providers
-- =====================================================
-- Purpose: Create default AI provider configurations
-- Date: 2025-11-02
-- =====================================================

BEGIN;

-- Insert AI providers list
INSERT INTO app_config (key, value, category, is_public, description)
VALUES (
  'ai_providers_list',
  '[
    {
      "id": "gemini-2.0-flash",
      "name": "Gemini 2.0 Flash",
      "provider": "google",
      "model": "gemini-2.0-flash-exp",
      "enabled": true,
      "description": "Google Gemini 2.0 Flash - Fastest model",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 0,
        "output": 0,
        "per": 1000000
      }
    },
    {
      "id": "gemini-1.5-flash",
      "name": "Gemini 1.5 Flash",
      "provider": "google",
      "model": "gemini-1.5-flash",
      "enabled": true,
      "description": "Google Gemini 1.5 Flash - Fast and efficient",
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
      "enabled": true,
      "description": "Google Gemini 1.5 Pro - Most capable",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 1.25,
        "output": 5.0,
        "per": 1000000
      }
    },
    {
      "id": "openai-gpt-4o",
      "name": "GPT-4o",
      "provider": "openai",
      "model": "gpt-4o",
      "enabled": false,
      "description": "OpenAI GPT-4o - Most advanced",
      "maxTokens": 4096,
      "temperature": 0.7,
      "pricing": {
        "input": 5.0,
        "output": 15.0,
        "per": 1000000
      }
    },
    {
      "id": "claude-3.5-sonnet",
      "name": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "model": "claude-3-5-sonnet-20241022",
      "enabled": false,
      "description": "Anthropic Claude 3.5 Sonnet",
      "maxTokens": 8192,
      "temperature": 0.7,
      "pricing": {
        "input": 3.0,
        "output": 15.0,
        "per": 1000000
      }
    }
  ]'::jsonb,
  'ai',
  true,
  'List of available AI providers for parsing and analysis'
)
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  updated_at = now();

-- Set default active provider
INSERT INTO app_config (key, value, category, is_public, description)
VALUES (
  'ai.active_provider',
  '"gemini-2.0-flash"'::jsonb,
  'ai',
  true,
  'Currently active AI provider ID'
)
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  updated_at = now();

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================
DO $$
DECLARE
  provider_count INTEGER;
BEGIN
  SELECT jsonb_array_length(value) INTO provider_count
  FROM app_config
  WHERE key = 'ai_providers_list';

  RAISE NOTICE '✅ AI providers seeded successfully!';
  RAISE NOTICE '📋 Total providers: %', provider_count;
  RAISE NOTICE '🎯 Active provider: gemini-2.0-flash';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT: Add API keys in System Admin → Cấu hình AI';
END $$;

-- Show seeded data
SELECT
  key,
  category,
  is_public,
  jsonb_array_length(value) as provider_count
FROM app_config
WHERE key = 'ai_providers_list';
