-- ===============================================
-- UI SYNC FIX - FORCE UI TO REFRESH OCR DATA
-- ===============================================

-- 1. Check if ComPDF provider exists in database
SELECT 'ComPDF Provider Check:' as check_type, COUNT(*) as count 
FROM ocr_provider_configs WHERE provider_id = 'compdf';

-- 2. Check if ComPDF instances exist
SELECT 'ComPDF Instance Check:' as check_type, COUNT(*) as count 
FROM ocr_instance_configs oi
JOIN ocr_provider_configs op ON oi.provider_config_id = op.id 
WHERE op.provider_id = 'compdf';

-- 3. Show all providers that should appear in UI
SELECT 
    provider_id,
    display_name,
    enabled,
    priority,
    created_at
FROM ocr_provider_configs 
ORDER BY priority;

-- 4. Show all instances that should appear in UI
SELECT 
    oi.instance_name,
    op.provider_id,
    op.display_name as provider_display_name,
    oi.enabled,
    oi.is_default,
    oi.priority,
    CASE 
        WHEN oi.credentials->>'public_key' IS NOT NULL AND oi.credentials->>'public_key' != '' THEN 'Has Keys'
        WHEN oi.credentials->>'api_key' IS NOT NULL AND oi.credentials->>'api_key' != '' THEN 'Has Key'
        ELSE 'No Key'
    END as key_status
FROM ocr_instance_configs oi
JOIN ocr_provider_configs op ON oi.provider_config_id = op.id
ORDER BY oi.priority;

-- 5. Check if there are any UI cache issues - update timestamps to force refresh
UPDATE ocr_provider_configs SET updated_at = now() WHERE provider_id = 'compdf';
UPDATE ocr_instance_configs SET updated_at = now() 
WHERE provider_config_id IN (SELECT id FROM ocr_provider_configs WHERE provider_id = 'compdf');

-- 6. Final verification
SELECT 'After timestamp update - All instances:' as status;
SELECT 
    ROW_NUMBER() OVER (ORDER BY oi.priority) as ui_order,
    oi.instance_name,
    op.display_name as provider,
    oi.enabled,
    oi.is_default,
    oi.updated_at
FROM ocr_instance_configs oi
JOIN ocr_provider_configs op ON oi.provider_config_id = op.id
ORDER BY oi.priority;