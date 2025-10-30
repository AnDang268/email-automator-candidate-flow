-- =====================================
-- OCR MIGRATION - FINAL VERSION
-- =====================================
-- Run this in Supabase Dashboard > SQL Editor

-- 1. CREATE PROVIDER CONFIGS TABLE
CREATE TABLE IF NOT EXISTS public.ocr_provider_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id VARCHAR(100) NOT NULL UNIQUE,
  provider_name VARCHAR(255) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  description TEXT,
  handler_class VARCHAR(255) DEFAULT 'OCRHandlerRegistry',
  handler_method VARCHAR(255) DEFAULT 'execute',
  required_fields TEXT[] DEFAULT '{}',
  config_schema JSONB DEFAULT '{}',
  default_config JSONB DEFAULT '{}',
  enabled BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  supported_formats TEXT[] DEFAULT ARRAY['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'bmp'],
  max_file_size_mb INTEGER DEFAULT 10,
  pricing_model VARCHAR(50) DEFAULT 'free',
  total_requests INTEGER DEFAULT 0,
  successful_requests INTEGER DEFAULT 0,
  failed_requests INTEGER DEFAULT 0,
  avg_processing_time_ms INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  supports_ai_analysis BOOLEAN DEFAULT false,
  ai_confidence_threshold DECIMAL DEFAULT 0.7,
  version VARCHAR(50) DEFAULT '1.0.0',
  documentation_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- 2. CREATE INSTANCE CONFIGS TABLE
CREATE TABLE IF NOT EXISTS public.ocr_instance_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_config_id UUID REFERENCES public.ocr_provider_configs(id) ON DELETE CASCADE,
  instance_name VARCHAR(255) NOT NULL,
  instance_description TEXT,
  config_data JSONB DEFAULT '{}',
  credentials JSONB DEFAULT '{}',
  enabled BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 100,
  total_requests INTEGER DEFAULT 0,
  successful_requests INTEGER DEFAULT 0,
  failed_requests INTEGER DEFAULT 0,
  last_success_at TIMESTAMPTZ,
  last_failure_at TIMESTAMPTZ,
  last_error_message TEXT,
  use_ai_analysis BOOLEAN DEFAULT true,
  ai_provider VARCHAR(50) DEFAULT 'gemini',
  ai_model VARCHAR(100) DEFAULT 'gemini-1.5-flash',
  ai_confidence_threshold DECIMAL DEFAULT 0.7,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  UNIQUE(provider_config_id, instance_name)
);

-- 3. CREATE INDEXES
CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_enabled ON public.ocr_provider_configs(enabled) WHERE enabled = true;
CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_priority ON public.ocr_provider_configs(priority) WHERE enabled = true;
CREATE INDEX IF NOT EXISTS idx_ocr_provider_configs_provider_id ON public.ocr_provider_configs(provider_id);
CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_enabled ON public.ocr_instance_configs(enabled) WHERE enabled = true;
CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_provider ON public.ocr_instance_configs(provider_config_id);
CREATE INDEX IF NOT EXISTS idx_ocr_instance_configs_default ON public.ocr_instance_configs(is_default) WHERE is_default = true;

-- 4. ENABLE RLS
ALTER TABLE public.ocr_provider_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ocr_instance_configs ENABLE ROW LEVEL SECURITY;

-- 5. CREATE RLS POLICIES
CREATE POLICY "Anyone can read OCR provider configs" ON public.ocr_provider_configs FOR SELECT USING (true);
CREATE POLICY "Anyone can read OCR instance configs" ON public.ocr_instance_configs FOR SELECT USING (true);
CREATE POLICY "Users can manage their OCR instances" ON public.ocr_instance_configs FOR ALL USING (created_by = auth.uid());

-- 6. INSERT DEFAULT PROVIDERS
INSERT INTO public.ocr_provider_configs (
  provider_id, provider_name, display_name, description,
  handler_class, handler_method, required_fields,
  config_schema, default_config,
  enabled, is_default, priority,
  supported_formats, max_file_size_mb, pricing_model,
  supports_ai_analysis, ai_confidence_threshold,
  version, documentation_url
) VALUES
('tesseract', 'Tesseract.js', 'Tesseract OCR (Free)', 'Client-side OCR using Tesseract.js engine. Completely free with no API limits.', 'TesseractHandler', 'execute', ARRAY[]::TEXT[], '{"language": {"type": "string", "enum": ["eng", "vie", "auto"], "default": "eng"}, "psm": {"type": "number", "default": 3}, "oem": {"type": "number", "default": 3}}'::jsonb, '{"language": "eng", "psm": 3, "oem": 3}'::jsonb, true, true, 1, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'application/pdf'], 10, 'free', true, 0.7, '5.0.0', 'https://tesseract.projectnaptha.com/'),
('compdf', 'CompDF API', 'CompDF OCR (High Quality)', 'Professional OCR service with high accuracy for documents and images.', 'CompDFHandler', 'execute', ARRAY['public_key', 'secret_key'], '{"public_key": {"type": "string", "required": true}, "secret_key": {"type": "string", "required": true}}'::jsonb, '{"language": "auto", "output_format": "text", "dpi": 300}'::jsonb, true, false, 2, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'application/pdf'], 50, 'paid', true, 0.8, '1.0.0', 'https://developer.compdf.com/ocr')
ON CONFLICT (provider_id) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = now();

-- 7. INSERT DEFAULT INSTANCES
INSERT INTO public.ocr_instance_configs (
  provider_config_id, instance_name, instance_description, config_data, credentials,
  enabled, is_default, priority, use_ai_analysis, ai_provider, ai_model, ai_confidence_threshold
) 
SELECT opc.id, 'Tesseract Free OCR', 'Default free OCR using Tesseract.js engine', '{"language": "eng", "psm": 3, "oem": 3}'::jsonb, '{}'::jsonb, true, true, 1, true, 'gemini', 'gemini-1.5-flash', 0.7
FROM public.ocr_provider_configs opc WHERE opc.provider_id = 'tesseract'
ON CONFLICT (provider_config_id, instance_name) DO NOTHING;

INSERT INTO public.ocr_instance_configs (
  provider_config_id, instance_name, instance_description, config_data, credentials,
  enabled, is_default, priority, use_ai_analysis, ai_provider, ai_model, ai_confidence_threshold
) 
SELECT opc.id, 'CompDF Production', 'Default CompDF instance with provided API credentials', '{"language": "auto", "output_format": "text", "dpi": 300}'::jsonb, '{"public_key": "public_key_7fd99d98a54df65927b703cdbd8dbd33", "secret_key": "secret_key_235318f80cbc0e79fc8a3eb605806c8a"}'::jsonb, true, false, 2, true, 'gemini', 'gemini-1.5-flash', 0.8
FROM public.ocr_provider_configs opc WHERE opc.provider_id = 'compdf'
ON CONFLICT (provider_config_id, instance_name) DO NOTHING;

-- 8. ADD OCR.SPACE PROVIDER (missing from defaults)
INSERT INTO public.ocr_provider_configs (
  provider_id, provider_name, display_name, description,
  handler_class, handler_method, required_fields,
  config_schema, default_config,
  enabled, is_default, priority,
  supported_formats, max_file_size_mb, pricing_model,
  supports_ai_analysis, ai_confidence_threshold,
  version, documentation_url
) VALUES
('ocr_space', 'OCR.space API', 'OCR.space (Freemium)', 'OCR.space API with free tier and paid plans for higher limits.', 'OCRSpaceHandler', 'execute', ARRAY['api_key'], '{"api_key": {"type": "string", "required": true}, "language": {"type": "string", "enum": ["eng", "vie"], "default": "eng"}, "scale": {"type": "boolean", "default": true}, "engine": {"type": "string", "enum": ["1", "2"], "default": "2"}}'::jsonb, '{"language": "eng", "scale": true, "engine": "2"}'::jsonb, true, false, 3, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'application/pdf'], 1, 'freemium', true, 0.75, '3.50', 'https://ocr.space/ocrapi'),
('google_vision', 'Google Cloud Vision', 'Google Vision API (Premium)', 'Google Cloud Vision API with highest accuracy and advanced features.', 'GoogleVisionHandler', 'execute', ARRAY['api_key'], '{"api_key": {"type": "string", "required": true}, "language_hints": {"type": "array", "items": {"type": "string"}, "default": ["en", "vi"]}}'::jsonb, '{"language_hints": ["en", "vi"]}'::jsonb, true, false, 4, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'application/pdf'], 20, 'paid', true, 0.9, '1.0.0', 'https://cloud.google.com/vision/docs/ocr')
ON CONFLICT (provider_id) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = now();

-- 9. MIGRATE OLD CONFIG FROM app_config
DO $$
DECLARE
    old_config JSONB;
    provider_record JSONB;
    provider_config_id UUID;
BEGIN
    -- Get old config
    SELECT value::JSONB INTO old_config 
    FROM app_config 
    WHERE key = 'ocr_providers_list';
    
    IF old_config IS NULL THEN
        RAISE NOTICE 'No old OCR config found to migrate';
        RETURN;
    END IF;
    
    RAISE NOTICE 'Found old OCR config, migrating % providers...', jsonb_array_length(old_config->'providers');
    
    -- Process each provider
    FOR provider_record IN SELECT * FROM jsonb_array_elements(old_config->'providers')
    LOOP
        -- Get provider config ID
        SELECT id INTO provider_config_id 
        FROM ocr_provider_configs 
        WHERE provider_id = (provider_record->>'id');
        
        IF provider_config_id IS NULL THEN
            RAISE NOTICE 'Provider % not found in new system, skipping', (provider_record->>'id');
            CONTINUE;
        END IF;
        
        -- Create instance from old config
        INSERT INTO ocr_instance_configs (
            provider_config_id,
            instance_name,
            instance_description,
            config_data,
            credentials,
            enabled,
            is_default,
            priority,
            total_requests,
            successful_requests,
            failed_requests,
            use_ai_analysis,
            ai_provider,
            ai_model,
            ai_confidence_threshold
        ) VALUES (
            provider_config_id,
            (provider_record->>'display_name') || ' (Migrated)',
            'Migrated from app_config: ' || COALESCE(provider_record->>'description', ''),
            (provider_record->'config') - 'apiKey',  -- Remove API key from config
            CASE 
                WHEN provider_record->'config'->>'apiKey' IS NOT NULL 
                THEN jsonb_build_object('api_key', provider_record->'config'->>'apiKey')
                ELSE '{}'::jsonb
            END,
            (provider_record->>'enabled')::boolean,
            (provider_record->>'is_default')::boolean,
            (provider_record->>'priority')::integer,
            COALESCE((provider_record->>'total_requests')::integer, 0),
            COALESCE((provider_record->>'successful_requests')::integer, 0),
            COALESCE((provider_record->>'failed_requests')::integer, 0),
            true,
            'gemini',
            'gemini-1.5-flash',
            0.8
        )
        ON CONFLICT (provider_config_id, instance_name) DO UPDATE SET
            config_data = EXCLUDED.config_data,
            credentials = EXCLUDED.credentials,
            enabled = EXCLUDED.enabled,
            is_default = EXCLUDED.is_default,
            priority = EXCLUDED.priority,
            updated_at = now();
        
        -- Update provider stats
        UPDATE ocr_provider_configs SET
            enabled = (provider_record->>'enabled')::boolean,
            total_requests = COALESCE((provider_record->>'total_requests')::integer, 0),
            successful_requests = COALESCE((provider_record->>'successful_requests')::integer, 0),
            failed_requests = COALESCE((provider_record->>'failed_requests')::integer, 0),
            avg_processing_time_ms = COALESCE((provider_record->>'avg_processing_time')::integer, 0),
            updated_at = now()
        WHERE id = provider_config_id;
        
        RAISE NOTICE 'Migrated provider: %', provider_record->>'display_name';
    END LOOP;
    
    -- Backup old config
    INSERT INTO app_config (key, value, description, category, data_type, is_active, created_at, updated_at)
    VALUES (
        'ocr_providers_list_backup_' || to_char(now(), 'YYYY_MM_DD_HH24_MI_SS'),
        old_config::text,
        'Backup of OCR config before migration to dedicated tables',
        'backup',
        'json',
        false,
        now(),
        now()
    ) ON CONFLICT DO NOTHING;
    
    -- Disable old config
    UPDATE app_config SET
        key = 'ocr_providers_list_migrated',
        description = 'MIGRATED TO OCR TABLES - Legacy config disabled on ' || now()::text,
        is_active = false,
        updated_at = now()
    WHERE key = 'ocr_providers_list';
    
    RAISE NOTICE 'Migration completed! Old config backed up and disabled.';
END $$;

-- 10. VERIFICATION
SELECT 'Providers created: ' || COUNT(*) FROM public.ocr_provider_configs;
SELECT 'Instances created: ' || COUNT(*) FROM public.ocr_instance_configs;

-- Show results
SELECT provider_id, display_name, enabled FROM public.ocr_provider_configs ORDER BY priority;
SELECT oi.instance_name, op.display_name as provider, oi.enabled, oi.is_default FROM public.ocr_instance_configs oi JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id ORDER BY oi.priority;