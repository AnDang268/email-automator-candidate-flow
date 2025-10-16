-- Check all N8N related configs in app_config table
-- Run this in Supabase SQL Editor

-- 1. Check all email configs
SELECT 
    key,
    value::json->>'config_name' as config_name,
    value::json->>'email_method' as method,
    value::json->>'n8n_webhook_url' as webhook_url,
    is_active,
    created_at,
    updated_at
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
ORDER BY created_at;

-- 2. Check webhook configs  
SELECT 
    key,
    value,
    description,
    is_active,
    created_at
FROM public.app_config 
WHERE key LIKE 'webhook.%' OR key LIKE '%n8n%'
ORDER BY created_at;

-- 3. Check email method setting
SELECT 
    key,
    value,
    description,
    is_active
FROM public.app_config 
WHERE key = 'email.method.active';

-- 4. Count total configs
SELECT 
    'Total email configs' as type,
    COUNT(*) as count
FROM public.app_config 
WHERE key LIKE 'email.config.%'

UNION ALL

SELECT 
    'N8N email configs' as type,
    COUNT(*) as count
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
AND value::json->>'email_method' = 'N8N'

UNION ALL

SELECT 
    'Webhook configs' as type,
    COUNT(*) as count
FROM public.app_config 
WHERE key LIKE 'webhook.%';

-- 5. Find duplicates
WITH email_configs AS (
    SELECT 
        key,
        value::json->>'config_name' as config_name,
        value::json->>'email_method' as method
    FROM public.app_config 
    WHERE key LIKE 'email.config.%'
)
SELECT 
    config_name,
    method,
    COUNT(*) as duplicate_count,
    STRING_AGG(key, ', ') as keys
FROM email_configs
GROUP BY config_name, method
HAVING COUNT(*) > 1;