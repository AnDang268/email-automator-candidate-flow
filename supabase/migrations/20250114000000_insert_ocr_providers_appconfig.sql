-- ================================================================
-- Migration: Insert OCR Providers into app_config
-- ================================================================
-- Date: 2025-01-14
-- Purpose: Store OCR provider configurations in app_config table
--          Using same pattern as AI providers (app_config key-value)
-- Pattern: Follows aiConfigService.ts approach
-- ================================================================

-- Insert OCR providers configuration into app_config
INSERT INTO public.app_config (key, value, description, created_at, updated_at)
VALUES (
  'ocr_providers_list',
  '{
    "providers": [
      {
        "id": "tesseract",
        "provider_name": "tesseract",
        "display_name": "Tesseract.js",
        "description": "Client-side OCR, FREE & unlimited",
        "enabled": true,
        "is_default": true,
        "priority": 10,
        "config": {
          "language": "vie",
          "scale": 4.0,
          "detectOrientation": true,
          "confidenceThreshold": 70
        },
        "total_requests": 0,
        "successful_requests": 0,
        "failed_requests": 0,
        "success_rate": 0,
        "avg_processing_time": 0,
        "current_month_usage": 0,
        "usage_month": "2025-01"
      },
      {
        "id": "ocr_space",
        "provider_name": "ocr_space",
        "display_name": "OCR.space API",
        "description": "Cloud OCR, FREE 25k/month, excellent for Vietnamese",
        "enabled": false,
        "is_default": false,
        "priority": 20,
        "config": {
          "apiKey": "",
          "endpoint": "https://api.ocr.space/parse/image",
          "engine": "2",
          "language": "vie",
          "scale": true,
          "detectOrientation": true,
          "monthlyLimit": 25000
        },
        "total_requests": 0,
        "successful_requests": 0,
        "failed_requests": 0,
        "success_rate": 0,
        "avg_processing_time": 0,
        "current_month_usage": 0,
        "usage_month": "2025-01"
      },
      {
        "id": "google_vision",
        "provider_name": "google_vision",
        "display_name": "Google Cloud Vision",
        "description": "Premium OCR, paid service, highest accuracy",
        "enabled": false,
        "is_default": false,
        "priority": 30,
        "config": {
          "apiKey": "",
          "endpoint": "https://vision.googleapis.com/v1/images:annotate",
          "features": ["TEXT_DETECTION"],
          "languageHints": ["vi"]
        },
        "total_requests": 0,
        "successful_requests": 0,
        "failed_requests": 0,
        "success_rate": 0,
        "avg_processing_time": 0,
        "current_month_usage": 0,
        "usage_month": "2025-01"
      }
    ]
  }'::jsonb,
  'OCR providers configuration - stores available OCR services with their settings',
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE
SET 
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = now();

-- Add comment
COMMENT ON TABLE public.app_config IS 'Application configuration key-value store. Stores AI, Email, OCR, and other system configs.';

-- ================================================================
-- Verification Query
-- ================================================================
-- Run this to verify the migration worked:
-- SELECT key, value, description FROM app_config WHERE key = 'ocr_providers_list';

-- ================================================================
-- Notes:
-- ================================================================
-- 1. Uses app_config table (existing pattern in system)
-- 2. Key: 'ocr_providers_list' (similar to 'ai_providers_list')
-- 3. Value: JSONB with 'providers' array
-- 4. Matches ocrAppConfigService.ts structure
-- 5. ON CONFLICT updates if key already exists
-- ================================================================
