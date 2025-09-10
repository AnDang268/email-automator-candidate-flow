-- Restore Gmail SMTP configuration
-- Run this in Supabase SQL Editor if Gmail config was accidentally deleted

-- 1. Check if Gmail config exists
SELECT 
    '=== CHECKING EXISTING EMAIL CONFIGS ===' as info;

SELECT 
    key,
    value::json->>'config_name' as config_name,
    value::json->>'email_method' as method,
    value::json->>'smtp_host' as smtp_host,
    is_active,
    created_at
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
ORDER BY created_at;

-- 2. Create Gmail config if missing
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES 
    (
        'email.config.gmail_smtp',
        '{"config_name":"Gmail","email_method":"DIRECT","smtp_host":"smtp.gmail.com","smtp_port":587,"smtp_username":"","smtp_from_email":"","smtp_from_name":"","smtp_use_tls":true,"smtp_use_ssl":false,"max_emails_per_hour":100,"max_emails_per_day":1000,"support_html":true,"support_plaintext":true,"description":"Gmail SMTP configuration","is_active":true}',
        'Gmail SMTP email configuration',
        'email',
        'json',
        false,
        false,
        true
    )
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- 3. Ensure both N8N and Gmail configs exist
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES 
    (
        'email.config.n8n_webhook_default',
        '{"config_name":"N8N Webhook (Default)","email_method":"N8N","n8n_webhook_url":"https://n8n.kienthanhtin.com/webhook/hr-automation","description":"Default N8N webhook configuration - always available","is_active":true}',
        'Default N8N webhook configuration - always available',
        'email',
        'json',
        false,
        false,
        true
    )
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- 4. Final verification
SELECT 
    '=== AFTER RESTORE ===' as info;

SELECT 
    key,
    value::json->>'config_name' as config_name,
    value::json->>'email_method' as method,
    value::json->>'smtp_host' as smtp_host,
    is_active,
    created_at
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
ORDER BY created_at;

SELECT 'Gmail config restored successfully - should show both Gmail and N8N configs above' as result;