-- Manual N8N config insertion for immediate testing
-- Run this in Supabase SQL Editor to create N8N config

INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active, created_at, updated_at)
VALUES (
  'email.config.n8n_default',
  '{"config_name":"N8N Default","email_method":"N8N","is_active":true,"description":"Default N8N webhook configuration for HR automation","n8n_webhook_url":"https://n8n.kienthanhtin.com/webhook/hr-automation","support_html":true,"support_plaintext":true,"max_emails_per_hour":1000,"max_emails_per_day":5000,"id":"n8n-default-001","created_at":"2025-09-10T10:00:00.000Z","updated_at":"2025-09-10T10:00:00.000Z"}',
  'Default N8N email configuration for HR automation workflow',
  'email',
  'json',
  false,
  false,
  true,
  now(),
  now()
)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- Verify the record was created
SELECT 
    key, 
    value::json->>'config_name' as config_name,
    value::json->>'email_method' as email_method,
    is_active,
    created_at
FROM public.app_config 
WHERE key = 'email.config.n8n_default';

-- Also check all email configs
SELECT key, value::json->>'config_name' as name, value::json->>'email_method' as method 
FROM public.app_config 
WHERE key LIKE 'email.config.%' 
AND is_active = true;