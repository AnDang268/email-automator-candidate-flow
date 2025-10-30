-- ===============================================
-- OCR MIGRATION PART 2 - MIGRATE OLD CONFIG
-- ===============================================
-- Run this after the main migration to import old config

-- 1. ADD MISSING PROVIDERS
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
('compdf', 'ComPDF OCR API', 'ComPDF (Premium)', 'ComPDF API with high accuracy OCR and document processing capabilities.', 'ComPDFHandler', 'execute', ARRAY['public_key', 'secret_key'], '{"public_key": {"type": "string", "required": true}, "secret_key": {"type": "string", "required": true}, "language": {"type": "string", "enum": ["auto", "eng", "vie"], "default": "auto"}, "output_format": {"type": "string", "enum": ["text", "json"], "default": "text"}}'::jsonb, '{"language": "auto", "output_format": "text"}'::jsonb, true, false, 1, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'application/pdf'], 10, 'paid', true, 0.85, '1.0.0', 'https://api.compdf.com/docs'),
('google_vision', 'Google Cloud Vision', 'Google Vision API (Premium)', 'Google Cloud Vision API with highest accuracy and advanced features.', 'GoogleVisionHandler', 'execute', ARRAY['api_key'], '{"api_key": {"type": "string", "required": true}, "language_hints": {"type": "array", "items": {"type": "string"}, "default": ["en", "vi"]}}'::jsonb, '{"language_hints": ["en", "vi"]}'::jsonb, true, false, 4, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'application/pdf'], 20, 'paid', true, 0.9, '1.0.0', 'https://cloud.google.com/vision/docs/ocr')
ON CONFLICT (provider_id) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = now();

-- 2. MIGRATE SPECIFIC OLD CONFIG
DO $$
DECLARE
    ocr_space_provider_id UUID;
    google_vision_provider_id UUID;
    compdf_provider_id UUID;
BEGIN
    -- Add ComPDF instance with your API keys
    SELECT id INTO compdf_provider_id FROM ocr_provider_configs WHERE provider_id = 'compdf';
    
    INSERT INTO ocr_instance_configs (
        provider_config_id,
        instance_name,
        instance_description,
        config_data,
        credentials,
        enabled,
        is_default,
        priority,
        use_ai_analysis,
        ai_provider,
        ai_model,
        ai_confidence_threshold
    ) VALUES (
        compdf_provider_id,
        'ComPDF API (Production)',
        'ComPDF OCR with high accuracy for PDF and image processing',
        '{"language": "auto", "output_format": "text", "extract_tables": true, "extract_images": false}'::jsonb,
        '{"public_key": "public_key_7fd99d98a54df65927b703cdbd8dbd33", "secret_key": "secret_key_235318f80cbc0e79fc8a3eb605806c8a"}'::jsonb,
        true,
        true,  -- Set ComPDF as new default
        1,     -- Highest priority
        true,
        'gemini',
        'gemini-1.5-flash',
        0.85
    )
    ON CONFLICT (provider_config_id, instance_name) DO UPDATE SET
        config_data = EXCLUDED.config_data,
        credentials = EXCLUDED.credentials,
        enabled = EXCLUDED.enabled,
        is_default = EXCLUDED.is_default,
        priority = EXCLUDED.priority,
        updated_at = now();

    -- Migrate OCR.space instance with API key K87989264488957
    SELECT id INTO ocr_space_provider_id FROM ocr_provider_configs WHERE provider_id = 'ocr_space';
    
    INSERT INTO ocr_instance_configs (
        provider_config_id,
        instance_name,
        instance_description,
        config_data,
        credentials,
        enabled,
        is_default,
        priority,
        use_ai_analysis,
        ai_provider,
        ai_model,
        ai_confidence_threshold
    ) VALUES (
        ocr_space_provider_id,
        'OCR.space API (Migrated)',
        'Migrated from app_config: Cloud OCR, FREE 25k/month, excellent for Vietnamese',
        '{"scale": true, "engine": "2", "language": "vie", "detectOrientation": true}'::jsonb,
        '{"api_key": "K87989264488957"}'::jsonb,
        true,
        false,  -- No longer default (ComPDF is now default)
        2,      -- Second priority after ComPDF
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
    
    -- Update Tesseract to not be default anymore
    UPDATE ocr_instance_configs SET 
        is_default = false,
        priority = 3
    WHERE instance_name = 'Tesseract Free OCR';
    
    -- Migrate Google Vision (disabled, no API key)
    SELECT id INTO google_vision_provider_id FROM ocr_provider_configs WHERE provider_id = 'google_vision';
    
    INSERT INTO ocr_instance_configs (
        provider_config_id,
        instance_name,
        instance_description,
        config_data,
        credentials,
        enabled,
        is_default,
        priority,
        use_ai_analysis,
        ai_provider,
        ai_model,
        ai_confidence_threshold
    ) VALUES (
        google_vision_provider_id,
        'Google Cloud Vision (Migrated)',
        'Migrated from app_config: Premium OCR, paid service, highest accuracy',
        '{"features": ["TEXT_DETECTION"], "languageHints": ["vi"]}'::jsonb,
        '{"api_key": ""}'::jsonb,
        false,  -- Disabled in old config
        false,
        4,
        true,
        'gemini',
        'gemini-1.5-flash',
        0.9
    )
    ON CONFLICT (provider_config_id, instance_name) DO NOTHING;
    
    RAISE NOTICE 'Old config migration completed!';
END $$;

-- 3. VERIFICATION
SELECT 'Total providers: ' || COUNT(*) FROM public.ocr_provider_configs;
SELECT 'Total instances: ' || COUNT(*) FROM public.ocr_instance_configs;

-- Show all instances with details
SELECT 
    oi.instance_name,
    op.display_name as provider,
    oi.enabled,
    oi.is_default,
    oi.priority,
    CASE 
        WHEN oi.credentials->>'api_key' != '' AND oi.credentials->>'api_key' IS NOT NULL THEN 'Has API Key'
        WHEN oi.credentials->>'public_key' != '' AND oi.credentials->>'public_key' IS NOT NULL THEN 'Has API Keys'
        ELSE 'No API Key' 
    END as api_status,
    CASE 
        WHEN oi.credentials->>'public_key' IS NOT NULL THEN CONCAT('PubKey: ', LEFT(oi.credentials->>'public_key', 15), '...')
        WHEN oi.credentials->>'api_key' IS NOT NULL THEN CONCAT('APIKey: ', LEFT(oi.credentials->>'api_key', 15), '...')
        ELSE 'No credentials'
    END as key_preview
FROM public.ocr_instance_configs oi 
JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id 
ORDER BY oi.priority;