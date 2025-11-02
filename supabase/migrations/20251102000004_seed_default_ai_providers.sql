-- =====================================================
-- Seed Default AI Providers
-- =====================================================
-- Purpose: Insert default AI providers into ai_providers table
-- Date: 2025-11-02
-- =====================================================

BEGIN;

-- Insert default AI providers
INSERT INTO ai_providers (
  id,
  provider_type,
  name,
  description,
  model,
  temperature,
  max_tokens,
  enabled,
  is_active,
  priority
) VALUES
-- Gemini 2.0 Flash (Free, Fastest, DEFAULT)
(
  'gemini-2.0-flash',
  'google',
  'Gemini 2.0 Flash',
  'Google Gemini 2.0 Flash - Fastest model, completely free',
  'gemini-2.0-flash-exp',
  0.7,
  8192,
  true,
  true,  -- Set as active provider
  1      -- Highest priority
),

-- Gemini 1.5 Flash
(
  'gemini-1.5-flash',
  'google',
  'Gemini 1.5 Flash',
  'Google Gemini 1.5 Flash - Fast and efficient',
  'gemini-1.5-flash',
  0.7,
  8192,
  true,
  false,
  2
),

-- Gemini 1.5 Pro
(
  'gemini-1.5-pro',
  'google',
  'Gemini 1.5 Pro',
  'Google Gemini 1.5 Pro - Most capable Gemini model',
  'gemini-1.5-pro',
  0.7,
  8192,
  true,
  false,
  3
),

-- OpenAI GPT-4o Mini
(
  'openai-gpt-4o-mini',
  'openai',
  'GPT-4o Mini',
  'OpenAI GPT-4o Mini - Affordable and capable',
  'gpt-4o-mini',
  0.7,
  4096,
  false,  -- Disabled by default (requires API key)
  false,
  4
),

-- OpenAI GPT-4o
(
  'openai-gpt-4o',
  'openai',
  'GPT-4o',
  'OpenAI GPT-4o - Most advanced OpenAI model',
  'gpt-4o',
  0.7,
  4096,
  false,  -- Disabled by default (requires API key)
  false,
  5
),

-- Claude 3.5 Sonnet
(
  'claude-3.5-sonnet',
  'anthropic',
  'Claude 3.5 Sonnet',
  'Anthropic Claude 3.5 Sonnet - Best for complex reasoning',
  'claude-3-5-sonnet-20241022',
  0.7,
  8192,
  false,  -- Disabled by default (requires API key)
  false,
  6
)

ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  model = EXCLUDED.model,
  provider_type = EXCLUDED.provider_type,
  temperature = EXCLUDED.temperature,
  max_tokens = EXCLUDED.max_tokens,
  priority = EXCLUDED.priority,
  updated_at = NOW();

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================
DO $$
DECLARE
  total_count INTEGER;
  enabled_count INTEGER;
  active_name TEXT;
BEGIN
  SELECT COUNT(*) INTO total_count FROM ai_providers;
  SELECT COUNT(*) INTO enabled_count FROM ai_providers WHERE enabled = true;
  SELECT name INTO active_name FROM ai_providers WHERE is_active = true LIMIT 1;

  RAISE NOTICE '✅ AI providers seeded successfully!';
  RAISE NOTICE '📋 Total providers: %', total_count;
  RAISE NOTICE '🟢 Enabled providers: %', enabled_count;
  RAISE NOTICE '🎯 Active provider: %', active_name;
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT:';
  RAISE NOTICE '   - Gemini providers are FREE and work without API key';
  RAISE NOTICE '   - OpenAI and Claude providers need API keys (add in System Admin)';
END $$;

-- Show seeded data
SELECT
  id,
  name,
  provider_type,
  model,
  enabled,
  is_active,
  priority
FROM ai_providers
ORDER BY priority;
