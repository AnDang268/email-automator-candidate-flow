-- =====================================================
-- INSTRUCTIONS: Copy this ENTIRE file and paste into Supabase SQL Editor
-- Then click "Run" button
-- =====================================================

-- Migration: Create ai_providers table
-- Date: 2025-11-02
-- Purpose: Replace scattered app_config rows with dedicated table for AI providers
-- Impact: Simplifies CRUD operations, improves performance, better data integrity

-- =====================================================
-- STEP 1: Create ai_providers table
-- =====================================================

CREATE TABLE IF NOT EXISTS ai_providers (
  -- Primary identification
  id TEXT PRIMARY KEY,                          -- Provider ID: 'gemini', 'openai', 'claude', custom IDs
  
  -- Provider metadata
  provider_type TEXT NOT NULL                   -- Provider type: 'google', 'openai', 'anthropic', 'custom'
    CHECK (provider_type IN ('google', 'openai', 'anthropic', 'custom')),
  name TEXT NOT NULL,                           -- Display name: 'Gemini 2.0 Flash', 'GPT-4o Mini'
  description TEXT,                             -- Optional description
  
  -- Authentication
  api_key TEXT,                                 -- API key (will be encrypted by app)
  endpoint TEXT,                                -- Custom API endpoint (nullable for default endpoints)
  
  -- Model configuration
  model TEXT NOT NULL,                          -- Model name: 'gemini-2.0-flash-exp', 'gpt-4o-mini'
  temperature NUMERIC DEFAULT 0.7               -- Sampling temperature (0.0 - 2.0)
    CHECK (temperature >= 0 AND temperature <= 2),
  max_tokens INTEGER DEFAULT 2000               -- Maximum tokens per request
    CHECK (max_tokens > 0 AND max_tokens <= 1000000),
  
  -- Status flags
  enabled BOOLEAN DEFAULT true,                 -- Provider enabled/disabled
  is_active BOOLEAN DEFAULT false,              -- Currently active provider (only one can be true)
  
  -- Priority and ordering
  priority INTEGER DEFAULT 100,                 -- Display priority (lower = higher priority)
  
  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- =====================================================
-- STEP 2: Create indexes for performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_ai_providers_enabled 
  ON ai_providers(enabled) WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_ai_providers_active 
  ON ai_providers(is_active) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_ai_providers_priority 
  ON ai_providers(priority, id);

CREATE INDEX IF NOT EXISTS idx_ai_providers_provider_type 
  ON ai_providers(provider_type);

-- =====================================================
-- STEP 3: Migrate data from app_config
-- =====================================================

-- Helper function to extract provider ID from key
CREATE OR REPLACE FUNCTION extract_provider_id(key_text TEXT) 
RETURNS TEXT AS $$
BEGIN
  -- Extract from pattern: ai.providers.{provider_id}.{field}
  RETURN SPLIT_PART(key_text, '.', 3);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Migrate existing providers
WITH provider_data AS (
  SELECT DISTINCT
    extract_provider_id(key) AS provider_id
  FROM app_config
  WHERE key LIKE 'ai.providers.%.%'
    AND key NOT LIKE 'ai.providers.active_provider'
),
provider_configs AS (
  SELECT 
    pd.provider_id,
    MAX(CASE WHEN ac.key LIKE '%.api_key' THEN ac.encrypted_value END) AS api_key,
    MAX(CASE WHEN ac.key LIKE '%.enabled' THEN ac.value END) AS enabled,
    MAX(CASE WHEN ac.key LIKE '%.model' THEN ac.value END) AS model,
    MAX(CASE WHEN ac.key LIKE '%.provider_type' THEN ac.value END) AS provider_type,
    MAX(CASE WHEN ac.key LIKE '%.endpoint' THEN ac.value END) AS endpoint,
    MAX(CASE WHEN ac.key LIKE '%.temperature' THEN ac.value::NUMERIC END) AS temperature,
    MAX(CASE WHEN ac.key LIKE '%.max_tokens' THEN ac.value::INTEGER END) AS max_tokens,
    MAX(CASE WHEN ac.key LIKE '%.name' THEN ac.value END) AS provider_name,
    MAX(CASE WHEN ac.key LIKE '%.description' THEN ac.value END) AS description
  FROM provider_data pd
  LEFT JOIN app_config ac ON ac.key LIKE 'ai.providers.' || pd.provider_id || '.%'
  GROUP BY pd.provider_id
)
INSERT INTO ai_providers (
  id, 
  provider_type, 
  name, 
  description,
  api_key, 
  endpoint,
  model, 
  temperature, 
  max_tokens,
  enabled, 
  is_active,
  priority
)
SELECT 
  provider_id,
  COALESCE(provider_type, 'custom'),
  COALESCE(provider_name, INITCAP(provider_id)),
  description,
  api_key,
  endpoint,
  COALESCE(model, 'default-model'),
  COALESCE(temperature, 0.7),
  COALESCE(max_tokens, 2000),
  COALESCE(enabled::BOOLEAN, true),
  false,  -- No provider active by default, will be set by active_provider config
  CASE provider_id
    WHEN 'gemini' THEN 1
    WHEN 'openai' THEN 2
    WHEN 'claude' THEN 3
    ELSE 100
  END
FROM provider_configs
WHERE provider_id IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Set active provider based on app_config.ai.active_provider
UPDATE ai_providers
SET is_active = true
WHERE id = (
  SELECT value 
  FROM app_config 
  WHERE key = 'ai.active_provider'
  LIMIT 1
);

-- Drop helper function
DROP FUNCTION IF EXISTS extract_provider_id(TEXT);

-- =====================================================
-- STEP 4: Add constraints
-- =====================================================

-- Only one provider can be active at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_providers_single_active 
  ON ai_providers(is_active) WHERE is_active = true;

-- Ensure priority is unique per provider
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_providers_unique_priority
  ON ai_providers(priority, id);

-- =====================================================
-- STEP 5: Add trigger for updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION update_ai_providers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ai_providers_updated_at
  BEFORE UPDATE ON ai_providers
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_providers_updated_at();

-- =====================================================
-- STEP 6: Add RLS policies
-- =====================================================

ALTER TABLE ai_providers ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view all providers
CREATE POLICY "Allow authenticated users to view AI providers"
  ON ai_providers
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to insert providers
CREATE POLICY "Allow authenticated users to create AI providers"
  ON ai_providers
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow authenticated users to update providers
CREATE POLICY "Allow authenticated users to update AI providers"
  ON ai_providers
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to delete providers (except active one)
CREATE POLICY "Allow authenticated users to delete inactive AI providers"
  ON ai_providers
  FOR DELETE
  TO authenticated
  USING (is_active = false);

-- =====================================================
-- STEP 7: Add comments
-- =====================================================

COMMENT ON TABLE ai_providers IS 'AI provider configurations - replaces scattered app_config rows';
COMMENT ON COLUMN ai_providers.id IS 'Unique provider identifier (lowercase, alphanumeric, hyphens)';
COMMENT ON COLUMN ai_providers.provider_type IS 'Provider type: google, openai, anthropic, custom';
COMMENT ON COLUMN ai_providers.api_key IS 'API key (encrypted by application before storage)';
COMMENT ON COLUMN ai_providers.is_active IS 'Currently active provider - only one can be true';
COMMENT ON COLUMN ai_providers.priority IS 'Display order priority (lower = higher priority)';

-- =====================================================
-- VERIFICATION: Run these queries to check results
-- =====================================================

-- 1. Count migrated providers
SELECT COUNT(*) as total_providers FROM ai_providers;

-- 2. Show all providers with status
SELECT id, name, model, enabled, is_active, priority 
FROM ai_providers 
ORDER BY priority, id;

-- 3. Check active provider
SELECT id, name, model FROM ai_providers WHERE is_active = true;

-- =====================================================
-- SUCCESS! Migration complete
-- Now reload your app at /system-admin to test
-- =====================================================
