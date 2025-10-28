-- Migration: Seed default OCR provider configurations
-- Purpose: Insert default OCR providers (Tesseract, CompDF, OCR.space, Google Vision)
-- Date: 2025-01-28

-- Insert default OCR provider configurations
INSERT INTO ocr_provider_configs (
    id,
    provider_id,
    provider_name,
    display_name,
    description,
    handler_class,
    handler_method,
    required_fields,
    config_schema,
    default_config,
    enabled,
    is_default,
    priority,
    supported_formats,
    max_file_size_mb,
    pricing_model,
    supports_ai_analysis,
    ai_confidence_threshold,
    total_requests,
    successful_requests,
    failed_requests,
    avg_processing_time_ms,
    version,
    documentation_url
) VALUES 
-- Tesseract.js (Client-side, Free)
(
    gen_random_uuid(),
    'tesseract',
    'Tesseract.js',
    'Tesseract OCR (Free)',
    'Client-side OCR using Tesseract.js engine. Completely free with no API limits.',
    'TesseractHandler',
    'execute',
    '[]'::text[],
    '{"language": {"type": "string", "enum": ["eng", "vie", "auto"], "default": "eng"}, "psm": {"type": "number", "default": 3}, "oem": {"type": "number", "default": 3}}'::jsonb,
    '{"language": "eng", "psm": 3, "oem": 3}'::jsonb,
    true,
    true,
    1,
    '["image/jpeg", "image/png", "image/webp", "image/bmp", "application/pdf"]'::text[],
    10,
    'free',
    true,
    0.7,
    0,
    0,
    0,
    2000,
    '5.0.0',
    'https://tesseract.projectnaptha.com/'
),

-- CompDF API (Paid, High Quality)
(
    gen_random_uuid(),
    'compdf',
    'CompDF API',
    'CompDF OCR (High Quality)',
    'Professional OCR service with high accuracy for documents and images.',
    'CompDFHandler',
    'execute',
    '["public_key", "secret_key"]'::text[],
    '{"public_key": {"type": "string", "required": true}, "secret_key": {"type": "string", "required": true}, "language": {"type": "string", "enum": ["eng", "vie", "auto"], "default": "auto"}, "output_format": {"type": "string", "enum": ["text", "pdf", "docx"], "default": "text"}}'::jsonb,
    '{"language": "auto", "output_format": "text", "dpi": 300}'::jsonb,
    true,
    false,
    2,
    '["image/jpeg", "image/png", "image/webp", "image/bmp", "application/pdf"]'::text[],
    50,
    'paid',
    true,
    0.8,
    0,
    0,
    0,
    3000,
    '1.0.0',
    'https://developer.compdf.com/ocr'
),

-- OCR.space API (Freemium)
(
    gen_random_uuid(),
    'ocr_space',
    'OCR.space API',
    'OCR.space (Freemium)',
    'OCR.space API with free tier and paid plans for higher limits.',
    'OCRSpaceHandler',
    'execute',
    '["api_key"]'::text[],
    '{"api_key": {"type": "string", "required": true}, "language": {"type": "string", "enum": ["eng", "vie", "ara", "chs", "cht", "cze", "dan", "dut", "fin", "fre", "ger", "gre", "hun", "kor", "ita", "jpn", "pol", "por", "rus", "slv", "spa", "swe", "tur"], "default": "eng"}, "scale": {"type": "boolean", "default": true}, "isTable": {"type": "boolean", "default": false}}'::jsonb,
    '{"language": "eng", "scale": true, "isTable": false, "OCREngine": 2}'::jsonb,
    true,
    false,
    3,
    '["image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp", "application/pdf"]'::text[],
    1,
    'freemium',
    true,
    0.75,
    0,
    0,
    0,
    4000,
    '3.50',
    'https://ocr.space/ocrapi'
),

-- Google Cloud Vision API (Paid, Highest Quality)
(
    gen_random_uuid(),
    'google_vision',
    'Google Cloud Vision',
    'Google Vision API (Premium)',
    'Google Cloud Vision API with highest accuracy and advanced features.',
    'GoogleVisionHandler',
    'execute',
    '["api_key"]'::text[],
    '{"api_key": {"type": "string", "required": true}, "language_hints": {"type": "array", "items": {"type": "string"}, "default": ["en", "vi"]}, "model_type": {"type": "string", "enum": ["builtin/stable", "builtin/latest"], "default": "builtin/stable"}}'::jsonb,
    '{"language_hints": ["en", "vi"], "model_type": "builtin/stable"}'::jsonb,
    true,
    false,
    4,
    '["image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp", "application/pdf"]'::text[],
    20,
    'paid',
    true,
    0.9,
    0,
    0,
    0,
    5000,
    '1.0.0',
    'https://cloud.google.com/vision/docs/ocr'
)
ON CONFLICT (provider_id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    description = EXCLUDED.description,
    config_schema = EXCLUDED.config_schema,
    default_config = EXCLUDED.default_config,
    supported_formats = EXCLUDED.supported_formats,
    max_file_size_mb = EXCLUDED.max_file_size_mb,
    documentation_url = EXCLUDED.documentation_url,
    updated_at = now();

-- Insert default CompDF instance with provided credentials
INSERT INTO ocr_instance_configs (
    id,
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
) 
SELECT 
    gen_random_uuid(),
    opc.id,
    'CompDF Production',
    'Default CompDF instance with provided API credentials',
    '{"language": "auto", "output_format": "text", "dpi": 300}'::jsonb,
    '{"public_key": "public_key_7fd99d98a54df65927b703cdbd8dbd33", "secret_key": "secret_key_235318f80cbc0e79fc8a3eb605806c8a"}'::jsonb,
    true,
    true,
    1,
    0,
    0,
    0,
    true,
    'gemini',
    'gemini-1.5-flash',
    0.8
FROM ocr_provider_configs opc
WHERE opc.provider_id = 'compdf'
ON CONFLICT DO NOTHING;

-- Insert default Tesseract instance (fallback)
INSERT INTO ocr_instance_configs (
    id,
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
) 
SELECT 
    gen_random_uuid(),
    opc.id,
    'Tesseract Fallback',
    'Free fallback OCR using Tesseract.js engine',
    '{"language": "eng", "psm": 3, "oem": 3}'::jsonb,
    '{}'::jsonb,
    true,
    false,
    2,
    0,
    0,
    0,
    true,
    'gemini',
    'gemini-1.5-flash',
    0.7
FROM ocr_provider_configs opc
WHERE opc.provider_id = 'tesseract'
ON CONFLICT DO NOTHING;

-- Create function to update OCR stats (helper for services)
CREATE OR REPLACE FUNCTION update_ocr_instance_stats(
    instance_uuid uuid,
    success_increment integer DEFAULT 0,
    failure_increment integer DEFAULT 0,
    processing_time_ms integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE ocr_instance_configs SET
        total_requests = total_requests + success_increment + failure_increment,
        successful_requests = successful_requests + success_increment,
        failed_requests = failed_requests + failure_increment,
        last_success_at = CASE WHEN success_increment > 0 THEN now() ELSE last_success_at END,
        last_failure_at = CASE WHEN failure_increment > 0 THEN now() ELSE last_failure_at END,
        avg_processing_time_ms = CASE 
            WHEN processing_time_ms IS NOT NULL AND total_requests > 0 THEN
                ((avg_processing_time_ms * total_requests) + processing_time_ms) / (total_requests + 1)
            ELSE avg_processing_time_ms
        END,
        updated_at = now()
    WHERE id = instance_uuid;
END;
$$;