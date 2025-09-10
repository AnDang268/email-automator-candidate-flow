-- Add N8N email configuration to app_config in proper format
-- This creates a default N8N config that will be visible in System Admin

-- Insert N8N email configuration as JSON in proper format
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES (
  'email.config.n8n_default',
  '{"config_name":"N8N Default","email_method":"N8N","is_active":true,"description":"Default N8N webhook configuration for HR automation","n8n_webhook_url":"https://n8n.kienthanhtin.com/webhook/hr-automation","support_html":true,"support_plaintext":true,"max_emails_per_hour":1000,"max_emails_per_day":5000}',
  'Default N8N email configuration for HR automation workflow',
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

-- Also ensure webhook config exists for N8N trigger
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
VALUES 
    ('webhook.n8n.hr_automation_url', 'https://n8n.kienthanhtin.com/webhook/hr-automation', 'N8N HR Automation webhook URL', 'webhook', 'string', false, false, true),
    ('email.method.active', 'N8N', 'Active email sending method (N8N or DIRECT)', 'email', 'string', false, false, true)
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- Comment on configuration
COMMENT ON COLUMN public.app_config.value IS 'Configuration value - JSON for email configs, string for simple values';

-- Verification query
DO $$
BEGIN
    RAISE NOTICE '✅ N8N email configuration added to app_config with key: email.config.n8n_default';
    RAISE NOTICE '✅ Webhook and method configurations updated';
    RAISE NOTICE '📧 System Admin should now show 1 email configuration';
END $$;