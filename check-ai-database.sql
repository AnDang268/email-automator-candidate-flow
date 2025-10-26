-- Check if AI providers are properly configured in database
SELECT 
    'ai_providers_list' as config_key,
    CASE 
        WHEN value IS NOT NULL THEN 'EXISTS'
        ELSE 'MISSING' 
    END as status,
    CASE 
        WHEN value IS NOT NULL THEN 
            (SELECT jsonb_array_length(value::jsonb)) 
        ELSE 0 
    END as provider_count,
    is_public,
    is_active
FROM app_config 
WHERE key = 'ai_providers_list'

UNION ALL

SELECT 
    'ai.active_provider' as config_key,
    CASE 
        WHEN value IS NOT NULL THEN 'EXISTS'
        ELSE 'MISSING' 
    END as status,
    0 as provider_count,
    is_public,
    is_active
FROM app_config 
WHERE key = 'ai.active_provider'

UNION ALL

SELECT 
    'total_ai_configs' as config_key,
    'COUNT' as status,
    COUNT(*)::int as provider_count,
    NULL as is_public,
    NULL as is_active
FROM app_config 
WHERE key LIKE 'ai%';