-- Check if ai_mapping_config table exists and has data
SELECT 
    'Table exists check' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_mapping_config') 
        THEN 'ai_mapping_config table EXISTS'
        ELSE 'ai_mapping_config table NOT FOUND'
    END as result;

-- Count records if table exists
SELECT 
    'Data check' as check_type,
    COUNT(*) as record_count,
    COUNT(CASE WHEN enabled = true THEN 1 END) as enabled_count
FROM ai_mapping_config
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_mapping_config');

-- Show enabled configs if any
SELECT 
    'Active configs' as check_type,
    name,
    enabled,
    auto_trigger,
    ai_provider
FROM ai_mapping_config 
WHERE enabled = true
AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_mapping_config');
