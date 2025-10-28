-- ===============================================
-- OCR UI FIX - UPDATE VERIFICATION QUERY
-- ===============================================
-- Fix the verification query to show ComPDF correctly

-- Show all instances with details (Updated query)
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
    oi.created_at
FROM public.ocr_instance_configs oi 
JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id 
ORDER BY oi.priority;

-- Count totals
SELECT 'Total providers: ' || COUNT(*) FROM public.ocr_provider_configs;
SELECT 'Total instances: ' || COUNT(*) FROM public.ocr_instance_configs;

-- Show only enabled instances
SELECT 
    'ENABLED: ' || oi.instance_name as status,
    op.provider_id,
    CASE WHEN oi.is_default THEN 'DEFAULT' ELSE 'BACKUP' END as role
FROM public.ocr_instance_configs oi 
JOIN public.ocr_provider_configs op ON oi.provider_config_id = op.id 
WHERE oi.enabled = true
ORDER BY oi.priority;

-- Check if ComPDF exists
SELECT 'ComPDF Status:' as check_type, 
       CASE WHEN EXISTS(SELECT 1 FROM ocr_provider_configs WHERE provider_id = 'compdf') 
            THEN 'ComPDF provider exists' 
            ELSE 'ComPDF provider NOT found' 
       END as result;

SELECT 'ComPDF Instance Status:' as check_type,
       CASE WHEN EXISTS(
         SELECT 1 FROM ocr_instance_configs oi 
         JOIN ocr_provider_configs op ON oi.provider_config_id = op.id 
         WHERE op.provider_id = 'compdf'
       ) 
       THEN 'ComPDF instance exists' 
       ELSE 'ComPDF instance NOT found' 
       END as result;