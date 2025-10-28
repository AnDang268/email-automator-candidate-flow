-- =====================================================
-- MIGRATION: Create OCR Provider Configuration System
-- =====================================================
-- Purpose: Replace hardcoded OCR providers with dynamic database-driven system
-- Features: UI manageable OCR providers with AI integration support
-- Date: 2025-10-28
-- =====================================================

BEGIN;

-- =====================================================
-- 1. CREATE OCR PROVIDER CONFIGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.ocr_provider_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Provider identification
  provider_id VARCHAR(100) NOT NULL UNIQUE,
  provider_name VARCHAR(255) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Provider configuration
  handler_class VARCHAR(255) DEFAULT 'OCRHandlerRegistry',
  handler_method VARCHAR(255) DEFAULT 'execute',
  required_fields TEXT[] DEFAULT '{}',
  
  -- Authentication & config
  config_schema JSONB DEFAULT '{}',     -- JSON schema for validation
  default_config JSONB DEFAULT '{}',    -- Default configuration
  
  -- Status & priority
  enabled BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  
  -- Capabilities
  supported_formats TEXT[] DEFAULT ARRAY['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp'],
  max_file_size_mb INTEGER DEFAULT 10,
  pricing_model VARCHAR(50) DEFAULT 'free', -- 'free', 'paid', 'freemium'
  
  -- Performance stats
  total_requests INTEGER DEFAULT 0,
  successful_requests INTEGER DEFAULT 0,
  failed_requests INTEGER DEFAULT 0,
  avg_processing_time_ms INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  
  -- AI Integration
  supports_ai_analysis BOOLEAN DEFAULT false,
  ai_confidence_threshold DECIMAL DEFAULT 0.7,
  
  -- Metadata
  version VARCHAR(50) DEFAULT '1.0.0',
  documentation_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- =====================================================
-- 2. CREATE INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_enabled 
  ON public.ocr_provider_configs(enabled) WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_priority 
  ON public.ocr_provider_configs(priority) WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_provider_id 
  ON public.ocr_provider_configs(provider_id);

-- =====================================================
-- 3. ENABLE RLS
-- =====================================================
ALTER TABLE public.ocr_provider_configs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Authenticated users can read OCR provider configs"
  ON public.ocr_provider_configs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin users can manage OCR provider configs"
  ON public.ocr_provider_configs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin', 'hr_admin')
    )
  );

-- =====================================================
-- 4. CREATE TRIGGER FOR updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_ocr_provider_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ocr_provider_configs_updated_at
    BEFORE UPDATE ON public.ocr_provider_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_ocr_provider_configs_updated_at();

-- =====================================================
-- 5. SEED DEFAULT OCR PROVIDERS
-- =====================================================
INSERT INTO public.ocr_provider_configs (
  provider_id, provider_name, display_name, description,
  handler_class, handler_method, required_fields,
  config_schema, default_config,
  enabled, is_default, priority,
  supported_formats, max_file_size_mb, pricing_model,
  supports_ai_analysis, ai_confidence_threshold,
  version, documentation_url
) VALUES
-- Tesseract.js (Free, client-side)
(
  'tesseract',
  'Tesseract.js',
  'Tesseract.js (Free, Offline)',
  'Client-side OCR using Tesseract.js. Works offline, supports Vietnamese and English. No API key required.',
  'OCRHandlerRegistry',
  'execute',
  ARRAY[]::TEXT[],
  '{
    "type": "object",
    "properties": {
      "language": {"type": "string", "default": "vie", "enum": ["vie", "eng", "vie+eng"]},
      "scale": {"type": "number", "default": 2.0, "minimum": 1.0, "maximum": 4.0}
    }
  }',
  '{"language": "vie", "scale": 2.0}',
  true, true, 10,
  ARRAY['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp'],
  10, 'free',
  true, 0.6,
  '1.0.0', 'https://tesseract.projectnaptha.com/'
),

-- CompDF (AI-powered)
(
  'compdf',
  'CompDF',
  'CompDF AI OCR',
  'AI-powered PDF text extraction with high accuracy. Requires CompDF API credentials.',
  'OCRHandlerRegistry',
  'execute',
  ARRAY['publicKey', 'secretKey'],
  '{
    "type": "object",
    "properties": {
      "publicKey": {"type": "string", "minLength": 10},
      "secretKey": {"type": "string", "minLength": 10},
      "projectName": {"type": "string", "default": "HR"}
    },
    "required": ["publicKey", "secretKey"]
  }',
  '{"projectName": "HR"}',
  false, false, 15,
  ARRAY['pdf'],
  50, 'paid',
  true, 0.9,
  '1.0.0', 'https://compdf.com/docs'
),

-- OCR.space (Free tier)
(
  'ocr_space',
  'OCR.space',
  'OCR.space API (Free Tier)',
  'Cloud OCR service with free tier (25,000 requests/month). Good for Vietnamese text.',
  'OCRHandlerRegistry',
  'execute',
  ARRAY['apiKey'],
  '{
    "type": "object",
    "properties": {
      "apiKey": {"type": "string", "minLength": 10},
      "language": {"type": "string", "default": "eng", "enum": ["eng", "vie"]},
      "engine": {"type": "string", "default": "2", "enum": ["1", "2"]},
      "scale": {"type": "boolean", "default": true},
      "detectOrientation": {"type": "boolean", "default": true}
    },
    "required": ["apiKey"]
  }',
  '{"language": "eng", "engine": "2", "scale": true, "detectOrientation": true}',
  false, false, 20,
  ARRAY['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp'],
  1, 'freemium',
  true, 0.85,
  '1.0.0', 'https://ocr.space/ocrapi'
),

-- Google Cloud Vision (Premium)
(
  'google_vision',
  'Google Vision',
  'Google Cloud Vision API',
  'Premium OCR service with highest accuracy. Requires Google Cloud API key and billing.',
  'OCRHandlerRegistry',
  'execute',
  ARRAY['apiKey'],
  '{
    "type": "object",
    "properties": {
      "apiKey": {"type": "string", "minLength": 20},
      "features": {"type": "array", "default": ["TEXT_DETECTION"]},
      "languageHints": {"type": "array", "default": ["vi", "en"]}
    },
    "required": ["apiKey"]
  }',
  '{"features": ["TEXT_DETECTION"], "languageHints": ["vi", "en"]}',
  false, false, 30,
  ARRAY['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp'],
  20, 'paid',
  true, 0.95,
  '1.0.0', 'https://cloud.google.com/vision/docs'
);

-- =====================================================
-- 6. CREATE OCR INSTANCE CONFIGS TABLE (User Settings)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.ocr_instance_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Reference to provider
  provider_config_id UUID REFERENCES public.ocr_provider_configs(id) ON DELETE CASCADE,
  
  -- Instance identification
  instance_name VARCHAR(255) NOT NULL,
  instance_description TEXT,
  
  -- User configuration
  config_data JSONB DEFAULT '{}',        -- User's specific config
  credentials JSONB DEFAULT '{}',        -- Encrypted API keys, etc.
  
  -- Status
  enabled BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  
  -- Usage tracking
  total_requests INTEGER DEFAULT 0,
  successful_requests INTEGER DEFAULT 0,
  failed_requests INTEGER DEFAULT 0,
  last_success_at TIMESTAMPTZ,
  last_failure_at TIMESTAMPTZ,
  last_error_message TEXT,
  
  -- AI Integration settings
  use_ai_analysis BOOLEAN DEFAULT true,
  ai_provider VARCHAR(50) DEFAULT 'gemini',  -- 'gemini', 'openai', 'claude'
  ai_model VARCHAR(100) DEFAULT 'gemini-1.5-flash',
  ai_confidence_threshold DECIMAL DEFAULT 0.7,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  
  UNIQUE(provider_config_id, instance_name)
);

-- =====================================================
-- 7. ENABLE RLS FOR INSTANCE CONFIGS
-- =====================================================
ALTER TABLE public.ocr_instance_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read OCR instance configs"
  ON public.ocr_instance_configs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can manage their OCR instance configs"
  ON public.ocr_instance_configs FOR ALL
  TO authenticated
  USING (created_by = auth.uid());

-- =====================================================
-- 8. CREATE INDEXES FOR INSTANCE CONFIGS
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_enabled 
  ON public.ocr_instance_configs(enabled) WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_provider 
  ON public.ocr_instance_configs(provider_config_id);

CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_default 
  ON public.ocr_instance_configs(is_default) WHERE is_default = true;

-- =====================================================
-- 9. CREATE TRIGGER FOR INSTANCE CONFIGS updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_ocr_instance_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ocr_instance_configs_updated_at
    BEFORE UPDATE ON public.ocr_instance_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_ocr_instance_configs_updated_at();

-- =====================================================
-- 10. MIGRATION FROM OLD SYSTEM (Optional)
-- =====================================================
-- If you have existing OCR configs in app_config, migrate them
DO $$
BEGIN
    -- Check if old config exists and migrate
    IF EXISTS (
        SELECT 1 FROM public.app_config 
        WHERE key = 'ocr_providers_list'
    ) THEN
        -- Get existing config
        DECLARE
            old_config JSONB;
            provider_record JSONB;
        BEGIN
            SELECT value INTO old_config 
            FROM public.app_config 
            WHERE key = 'ocr_providers_list';
            
            -- Migrate each provider from old config
            FOR provider_record IN SELECT * FROM jsonb_array_elements(old_config->'providers')
            LOOP
                INSERT INTO public.ocr_instance_configs (
                    provider_config_id,
                    instance_name,
                    config_data,
                    credentials,
                    enabled,
                    is_default,
                    priority
                )
                SELECT 
                    ppc.id,
                    (provider_record->>'display_name') || ' (Migrated)',
                    provider_record->'config',
                    provider_record->'config',
                    (provider_record->>'enabled')::boolean,
                    (provider_record->>'is_default')::boolean,
                    (provider_record->>'priority')::integer
                FROM public.ocr_provider_configs ppc
                WHERE ppc.provider_id = (provider_record->>'id')
                ON CONFLICT (provider_config_id, instance_name) DO NOTHING;
            END LOOP;
            
            RAISE NOTICE '✅ Migrated OCR providers from app_config';
        END;
    END IF;
END $$;

COMMIT;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Check created tables
SELECT 
  'ocr_provider_configs' as table_name,
  COUNT(*) as total_providers,
  COUNT(*) FILTER (WHERE enabled = true) as enabled_providers,
  COUNT(*) FILTER (WHERE is_default = true) as default_providers
FROM public.ocr_provider_configs
UNION ALL
SELECT 
  'ocr_instance_configs' as table_name,
  COUNT(*) as total_instances,
  COUNT(*) FILTER (WHERE enabled = true) as enabled_instances,
  COUNT(*) FILTER (WHERE is_default = true) as default_instances
FROM public.ocr_instance_configs;

-- Show available providers
SELECT 
  provider_id,
  display_name,
  pricing_model,
  enabled,
  is_default,
  priority,
  supports_ai_analysis
FROM public.ocr_provider_configs
ORDER BY priority;

DO $$ BEGIN
    RAISE NOTICE '🎉 OCR Provider Configuration System created successfully!';
    RAISE NOTICE '📋 Next steps:';
    RAISE NOTICE '1. Update frontend to use new OCR system';
    RAISE NOTICE '2. Create UI for managing OCR instances';
    RAISE NOTICE '3. Test OCR providers with CompDF credentials';
    RAISE NOTICE '4. Configure AI integration for each provider';
END $$;