-- Migration: Fix OCR default provider - Only Tesseract should be default
-- Purpose: Reset is_default flags to match original design (Tesseract = default, others = false)
-- Date: 2025-11-01
-- Reason: Migration 20251028000002 migrated wrong is_default values from legacy app_config

-- ==============================================================
-- Step 1: Reset all providers to is_default = false first
-- ==============================================================
UPDATE public.ocr_provider_configs
SET 
    is_default = false,
    updated_at = now()
WHERE is_default = true AND provider_id != 'tesseract';

RAISE NOTICE 'Reset is_default for non-Tesseract providers';

-- ==============================================================
-- Step 2: Set Tesseract as the only default provider
-- ==============================================================
UPDATE public.ocr_provider_configs
SET 
    is_default = true,
    enabled = true,
    updated_at = now()
WHERE provider_id = 'tesseract';

RAISE NOTICE 'Set Tesseract as default OCR provider';

-- ==============================================================
-- Step 3: Verification query (comment out for production)
-- ==============================================================
-- SELECT 
--     provider_id,
--     provider_name,
--     enabled,
--     is_default,
--     priority
-- FROM public.ocr_provider_configs
-- ORDER BY priority ASC;

-- Expected result:
-- tesseract     | Tesseract.js | true  | true  | 10
-- compdf        | CompDF       | false | false | 15
-- ocr_space     | OCR.space    | false | false | 20
-- google_vision | Google Vision| false | false | 30
