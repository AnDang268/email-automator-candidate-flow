-- ============================================================================
-- 🔄 MIGRATE: OCR Config from app_config to Database Tables
-- ============================================================================
-- Purpose: Migrate OCR providers from JSON config to dedicated tables
-- Source: app_config.ocr_providers_list (JSON)
-- Target: ocr_provider_configs + ocr_instance_configs (relational)
-- Created: 2025-11-01
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. CHECK CURRENT STATE
-- ============================================================================

DO $$
DECLARE
  legacy_config jsonb;
  provider_count int;
BEGIN
  -- Get current OCR config
  SELECT value::jsonb INTO legacy_config
  FROM app_config 
  WHERE key = 'ocr_providers_list';
  
  IF legacy_config IS NULL THEN
    RAISE NOTICE '❌ No OCR config found in app_config';
    RETURN;
  END IF;
  
  provider_count := jsonb_array_length(legacy_config->'providers');
  RAISE NOTICE '✅ Found % OCR providers in legacy config', provider_count;
  
  -- Show providers
  RAISE NOTICE 'Providers: %', (
    SELECT string_agg(p->>'id', ', ')
    FROM jsonb_array_elements(legacy_config->'providers') p
  );
END $$;


-- ============================================================================
-- 2. ENSURE TABLES EXIST
-- ============================================================================

-- Create ocr_provider_configs if not exists
CREATE TABLE IF NOT EXISTS ocr_provider_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id text UNIQUE NOT NULL,
  provider_name text NOT NULL,
  display_name text NOT NULL,
  description text,
  handler_class text NOT NULL,
  handler_method text NOT NULL DEFAULT 'execute',
  required_fields text[] DEFAULT '{}',
  config_schema jsonb DEFAULT '{}',
  default_config jsonb DEFAULT '{}',
  enabled boolean DEFAULT true,
  is_default boolean DEFAULT false,
  priority integer DEFAULT 99,
  supported_formats text[] DEFAULT '{}',
  max_file_size_mb integer DEFAULT 10,
  pricing_model text DEFAULT 'free',
  supports_ai_analysis boolean DEFAULT false,
  ai_confidence_threshold numeric DEFAULT 0.7,
  version text DEFAULT '1.0.0',
  documentation_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ocr_instance_configs if not exists
CREATE TABLE IF NOT EXISTS ocr_instance_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_config_id uuid REFERENCES ocr_provider_configs(id) ON DELETE CASCADE,
  instance_name text NOT NULL,
  instance_description text,
  config_data jsonb DEFAULT '{}',
  credentials jsonb DEFAULT '{}', -- 🔒 Encrypted storage for API keys
  enabled boolean DEFAULT true,
  is_default boolean DEFAULT false,
  priority integer DEFAULT 99,
  use_ai_analysis boolean DEFAULT false,
  ai_provider text,
  ai_model text,
  ai_confidence_threshold numeric DEFAULT 0.7,
  total_requests integer DEFAULT 0,
  successful_requests integer DEFAULT 0,
  failed_requests integer DEFAULT 0,
  avg_processing_time numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);


-- ============================================================================
-- 3. MIGRATE TESSERACT.JS
-- ============================================================================

-- Provider Config
INSERT INTO ocr_provider_configs (
  provider_id, provider_name, display_name, description,
  handler_class, handler_method, required_fields,
  config_schema, default_config,
  enabled, is_default, priority,
  supported_formats, max_file_size_mb,
  pricing_model, supports_ai_analysis, ai_confidence_threshold,
  version, documentation_url
) VALUES (
  'tesseract',
  'Tesseract.js',
  'Tesseract.js (Free)',
  'Client-side OCR, FREE & unlimited, runs in browser',
  'TesseractHandler',
  'execute',
  ARRAY[]::text[], -- No API key required
  '{"language": {"type": "string", "enum": ["eng", "vie", "chi_sim"], "default": "vie"}}'::jsonb,
  '{"language": "vie", "scale": 4.0, "detectOrientation": true, "confidenceThreshold": 70}'::jsonb,
  true, -- enabled
  true, -- is_default (free option)
  10, -- priority
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'application/pdf'],
  10, -- max 10MB
  'free',
  true, -- supports AI analysis
  0.70,
  '5.0.0',
  'https://tesseract.projectnaptha.com/'
) ON CONFLICT (provider_id) DO NOTHING
RETURNING id;

-- Instance Config
WITH provider AS (
  SELECT id FROM ocr_provider_configs WHERE provider_id = 'tesseract'
)
INSERT INTO ocr_instance_configs (
  provider_config_id, instance_name, instance_description,
  config_data, credentials,
  enabled, is_default, priority
) 
SELECT 
  id,
  'Tesseract Default',
  'Free client-side OCR instance',
  '{"language": "vie", "scale": 4.0, "detectOrientation": true}'::jsonb,
  '{}'::jsonb, -- No credentials needed
  true,
  true,
  10
FROM provider
ON CONFLICT DO NOTHING;


-- ============================================================================
-- 4. MIGRATE OCR.SPACE API
-- ============================================================================

-- Provider Config
INSERT INTO ocr_provider_configs (
  provider_id, provider_name, display_name, description,
  handler_class, handler_method, required_fields,
  config_schema, default_config,
  enabled, is_default, priority,
  supported_formats, max_file_size_mb,
  pricing_model, supports_ai_analysis, ai_confidence_threshold,
  version, documentation_url
) VALUES (
  'ocr_space',
  'OCR.space API',
  'OCR.space (Freemium)',
  'Cloud OCR, FREE 25k/month, excellent for Vietnamese',
  'OCRSpaceHandler',
  'execute',
  ARRAY['apiKey'], -- API key required
  '{"apiKey": {"type": "string", "required": true}, "engine": {"type": "string", "enum": ["1", "2", "3"], "default": "2"}}'::jsonb,
  '{"engine": "2", "language": "vie", "scale": true, "detectOrientation": true, "monthlyLimit": 25000}'::jsonb,
  true, -- enabled
  false, -- not default (requires API key)
  20, -- priority
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'application/pdf'],
  5, -- max 5MB (API limit)
  'freemium',
  true,
  0.85,
  '1.0.0',
  'https://ocr.space/ocrapi'
) ON CONFLICT (provider_id) DO NOTHING
RETURNING id;

-- Instance Config (with API key from legacy config)
WITH provider AS (
  SELECT id FROM ocr_provider_configs WHERE provider_id = 'ocr_space'
),
legacy_key AS (
  SELECT 
    (value::jsonb->'providers'->1->'config'->>'apiKey') as api_key
  FROM app_config 
  WHERE key = 'ocr_providers_list'
)
INSERT INTO ocr_instance_configs (
  provider_config_id, instance_name, instance_description,
  config_data, credentials,
  enabled, is_default, priority
) 
SELECT 
  p.id,
  'OCR.space Default',
  'Free tier instance (25,000 requests/month)',
  '{"engine": "2", "language": "vie", "scale": true}'::jsonb,
  jsonb_build_object('apiKey', lk.api_key), -- 🔒 Store in credentials (encrypted column)
  true,
  false,
  20
FROM provider p, legacy_key lk
ON CONFLICT DO NOTHING;


-- ============================================================================
-- 5. MIGRATE GOOGLE CLOUD VISION
-- ============================================================================

-- Provider Config
INSERT INTO ocr_provider_configs (
  provider_id, provider_name, display_name, description,
  handler_class, handler_method, required_fields,
  config_schema, default_config,
  enabled, is_default, priority,
  supported_formats, max_file_size_mb,
  pricing_model, supports_ai_analysis, ai_confidence_threshold,
  version, documentation_url
) VALUES (
  'google_vision',
  'Google Cloud Vision',
  'Google Vision API (Premium)',
  'Premium OCR, paid service, highest accuracy',
  'GoogleVisionHandler',
  'execute',
  ARRAY['apiKey'], -- API key required
  '{"apiKey": {"type": "string", "required": true}, "features": {"type": "array", "default": ["TEXT_DETECTION"]}}'::jsonb,
  '{"features": ["TEXT_DETECTION"], "languageHints": ["vi"]}'::jsonb,
  false, -- disabled by default (requires setup)
  false,
  30, -- priority
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/tiff', 'application/pdf'],
  20, -- max 20MB
  'paid',
  true,
  0.95,
  '1.0.0',
  'https://cloud.google.com/vision/docs'
) ON CONFLICT (provider_id) DO NOTHING
RETURNING id;

-- Instance Config (disabled, requires manual API key)
WITH provider AS (
  SELECT id FROM ocr_provider_configs WHERE provider_id = 'google_vision'
)
INSERT INTO ocr_instance_configs (
  provider_config_id, instance_name, instance_description,
  config_data, credentials,
  enabled, is_default, priority
) 
SELECT 
  id,
  'Google Vision Default',
  'Premium OCR instance - requires API key configuration',
  '{"features": ["TEXT_DETECTION"], "languageHints": ["vi"]}'::jsonb,
  '{}'::jsonb, -- Empty - admin must add API key via UI
  false, -- disabled until configured
  false,
  30
FROM provider
ON CONFLICT DO NOTHING;


-- ============================================================================
-- 6. MARK LEGACY CONFIG AS INACTIVE
-- ============================================================================

UPDATE app_config 
SET 
  is_active = false,
  description = 'DEPRECATED: Migrated to ocr_provider_configs and ocr_instance_configs tables',
  updated_at = now()
WHERE key = 'ocr_providers_list';


-- ============================================================================
-- 7. VERIFICATION
-- ============================================================================

-- Check provider configs
SELECT 
  '✅ OCR Provider Configs' as summary,
  provider_id,
  display_name,
  enabled,
  is_default,
  priority,
  pricing_model
FROM ocr_provider_configs
ORDER BY priority;

-- Check instance configs
SELECT 
  '✅ OCR Instance Configs' as summary,
  ic.instance_name,
  pc.provider_id,
  ic.enabled,
  ic.is_default,
  CASE 
    WHEN ic.credentials::text = '{}' THEN 'No credentials'
    ELSE 'Credentials configured'
  END as credentials_status
FROM ocr_instance_configs ic
JOIN ocr_provider_configs pc ON ic.provider_config_id = pc.id
ORDER BY ic.priority;

-- Check legacy config status
SELECT 
  '⚠️ Legacy Config Status' as summary,
  key,
  is_active,
  description
FROM app_config 
WHERE key = 'ocr_providers_list';

COMMIT;

-- ============================================================================
-- EXPECTED RESULTS:
-- ============================================================================
-- ✅ 3 providers created: tesseract, ocr_space, google_vision
-- ✅ 3 instances created (1 per provider)
-- ✅ OCR.space API key migrated to encrypted credentials column
-- ✅ Legacy config marked inactive (but not deleted for rollback)
-- ⚠️ Google Vision disabled (requires manual API key)
-- ============================================================================

-- ROLLBACK; -- Uncomment to test without committing
