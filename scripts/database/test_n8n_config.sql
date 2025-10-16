-- Quick test: Add N8N config to see in System Admin
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES (
  'email.config.n8n_default',
  '{"config_name":"N8N Default","email_method":"N8N","is_active":true,"description":"Default N8N webhook configuration","n8n_webhook_url":"https://n8n.kienthanhtin.com/webhook/hr-automation","support_html":true,"support_plaintext":true,"max_emails_per_hour":1000,"max_emails_per_day":5000}',
  'Default N8N email configuration',
  'email',
  'json',
  false,
  false,
  true
)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    is_active = true,
    updated_at = now();

-- Check result
SELECT key, value, description, is_active FROM public.app_config WHERE key = 'email.config.n8n_default';