-- ===============================================
-- FINAL VERIFICATION - CHECK ALL OCR INSTANCES
-- ===============================================

-- Show all instances with corrected key detection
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

-- Show which one is default
SELECT 
    'DEFAULT OCR: ' || oi.instance_name as default_provider,
    op.display_name as provider_type
FROM public.ocr_instance_configs oi 
JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id 
WHERE oi.is_default = true;