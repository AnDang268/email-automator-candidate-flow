-- Simple cleanup script for duplicate N8N configs
-- Run this in Supabase SQL Editor

-- 1. Check current N8N configs
SELECT 
    '=== CURRENT N8N CONFIGS ===' as info;

SELECT 
    key,
    value::json->>'config_name' as config_name,
    value::json->>'email_method' as method,
    is_active,
    created_at
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
AND value::json->>'email_method' = 'N8N'
ORDER BY created_at;

-- 2. Delete duplicate N8N configs (keep oldest)
WITH ranked_n8n_configs AS (
    SELECT 
        key,
        value::json->>'config_name' as config_name,
        created_at,
        ROW_NUMBER() OVER (
            PARTITION BY value::json->>'email_method' 
            ORDER BY created_at ASC
        ) as rn
    FROM public.app_config 
    WHERE key LIKE 'email.config.%' 
    AND value::json->>'email_method' = 'N8N'
),
configs_to_delete AS (
    SELECT key 
    FROM ranked_n8n_configs 
    WHERE rn > 1
)
DELETE FROM public.app_config 
WHERE key IN (SELECT key FROM configs_to_delete);

-- 3. Update remaining N8N config
UPDATE public.app_config 
SET 
    value = jsonb_set(
        value::jsonb,
        '{description}',
        '"Default N8N webhook configuration - always available"'
    ),
    description = 'Default N8N webhook configuration - always available',
    is_active = true,
    updated_at = now()
WHERE key LIKE 'email.config.%' 
AND value::json->>'email_method' = 'N8N';

-- 4. Ensure webhook configs exist
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES 
    ('webhook.n8n.hr_automation_url', 'https://n8n.kienthanhtin.com/webhook/hr-automation', 'N8N HR Automation webhook URL', 'webhook', 'string', false, false, true),
    ('email.method.active', 'N8N', 'Active email sending method (N8N or DIRECT)', 'email', 'string', false, false, true)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- 5. Final verification
SELECT 
    '=== AFTER CLEANUP ===' as info;

SELECT 
    'N8N email configs' as type,
    COUNT(*) as count,
    STRING_AGG(key, ', ') as keys
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
AND value::json->>'email_method' = 'N8N';

SELECT 'Cleanup completed - should show exactly 1 N8N config above' as result;