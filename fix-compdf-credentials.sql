-- ===============================================
-- FIX COMPDF CREDENTIALS - DEBUG AND REPAIR
-- ===============================================

-- 1. CHECK CURRENT COMPDF CREDENTIALS
SELECT 
    oi.instance_name,
    oi.credentials,
    CASE 
        WHEN oi.credentials->>'public_key' IS NOT NULL AND oi.credentials->>'public_key' != '' THEN 'Has public_key'
        WHEN oi.credentials->>'api_key' IS NOT NULL AND oi.credentials->>'api_key' != '' THEN 'Has api_key'
        ELSE 'No credentials found'
    END as credential_status,
    oi.priority,
    oi.is_default
FROM public.ocr_instance_configs oi 
JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id 
WHERE op.provider_id = 'compdf'
ORDER BY oi.priority;

-- 2. DELETE DUPLICATE COMPDF INSTANCE (keep only the Production one)
DELETE FROM public.ocr_instance_configs 
WHERE instance_name = 'CompDF Production'  -- Delete the duplicate
AND provider_config_id IN (
    SELECT id FROM ocr_provider_configs WHERE provider_id = 'compdf'
);

-- 3. UPDATE THE MAIN COMPDF INSTANCE WITH CORRECT CREDENTIALS
UPDATE public.ocr_instance_configs 
SET 
    credentials = '{"public_key": "public_key_7fd99d98a54df65927b703cdbd8dbd33", "secret_key": "secret_key_235318f80cbc0e79fc8a3eb605806c8a"}'::jsonb,
    updated_at = now()
WHERE instance_name = 'ComPDF API (Production)'
AND provider_config_id IN (
    SELECT id FROM ocr_provider_configs WHERE provider_id = 'compdf'
);

-- 4. ENSURE ONLY ONE DEFAULT INSTANCE
UPDATE public.ocr_instance_configs 
SET is_default = false 
WHERE is_default = true 
AND instance_name != 'ComPDF API (Production)';

UPDATE public.ocr_instance_configs 
SET is_default = true 
WHERE instance_name = 'ComPDF API (Production)';

-- 5. VERIFICATION WITH BETTER KEY DETECTION
SELECT 
    oi.instance_name,
    op.display_name as provider,
    oi.enabled,
    oi.is_default,
    oi.priority,
    CASE 
        WHEN oi.credentials->>'api_key' IS NOT NULL AND oi.credentials->>'api_key' != '' THEN 'Has API Key'
        WHEN oi.credentials->>'public_key' IS NOT NULL AND oi.credentials->>'public_key' != '' THEN 'Has API Keys'
        ELSE 'No API Key' 
    END as api_status,
    CASE 
        WHEN oi.credentials->>'public_key' IS NOT NULL THEN 
            'PubKey: ' || LEFT(oi.credentials->>'public_key', 20) || '...'
        WHEN oi.credentials->>'api_key' IS NOT NULL THEN 
            'APIKey: ' || LEFT(oi.credentials->>'api_key', 15) || '...'
        ELSE 'No keys'
    END as key_preview
FROM public.ocr_instance_configs oi 
JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id 
ORDER BY oi.priority;

-- 6. COUNT CHECK
SELECT 'Total instances after cleanup: ' || COUNT(*) FROM public.ocr_instance_configs;