-- Consolidate all configuration tables into unified app_config table
-- This migration combines: webhook_config, email_configs, and app_config into one table

-- Create the unified configuration table
CREATE TABLE IF NOT EXISTS public.app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(255) NOT NULL UNIQUE,
  value TEXT,
  encrypted_value TEXT, -- For sensitive values like passwords, API keys
  description TEXT,
  category VARCHAR(100) DEFAULT 'general', -- ui, email, webhook, file_processing, excel, security, api, sharelink
  data_type VARCHAR(50) DEFAULT 'string', -- string, number, boolean, json
  is_encrypted BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false, -- Can be read by client-side code
  is_active BOOLEAN DEFAULT true, -- For configurations that can be enabled/disabled
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_app_config_key ON public.app_config(key);
CREATE INDEX IF NOT EXISTS idx_app_config_category ON public.app_config(category);
CREATE INDEX IF NOT EXISTS idx_app_config_public ON public.app_config(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_app_config_active ON public.app_config(is_active) WHERE is_active = true;

-- Migrate data from existing tables if they exist

-- Migrate webhook_config data
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
SELECT 
    'webhook.' || name || '.url',
    url,
    'Webhook URL for ' || name,
    'webhook',
    'string',
    false,
    false,
    is_active
FROM public.webhook_config
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_config')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    is_active = EXCLUDED.is_active,
    updated_at = now();

INSERT INTO public.app_config (key, encrypted_value, description, category, data_type, is_encrypted, is_public, is_active)
SELECT 
    'webhook.' || name || '.secret_key',
    secret_key,
    'Webhook secret key for ' || name,
    'webhook',
    'string',
    true,
    false,
    is_active
FROM public.webhook_config
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_config')
  AND secret_key IS NOT NULL
ON CONFLICT (key) DO UPDATE SET
    encrypted_value = EXCLUDED.encrypted_value,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- Migrate email_configs data
INSERT INTO public.app_config (key, value, description, category, data_type, is_encrypted, is_public, is_active)
SELECT 
    'email.method',
    email_method,
    'Email delivery method: ' || config_name,
    'email',
    'string',
    false,
    false,
    is_active
FROM public.email_configs
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_configs')
  AND is_active = true
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    updated_at = now();

-- Migrate SMTP settings from email_configs
DO $$
DECLARE
    config_record RECORD;
BEGIN
    -- Check if email_configs table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_configs') THEN
        FOR config_record IN 
            SELECT * FROM public.email_configs WHERE is_active = true
        LOOP
            -- SMTP Host
            IF config_record.smtp_host IS NOT NULL THEN
                INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
                VALUES ('email.smtp.host', config_record.smtp_host, 'SMTP server hostname', 'email', 'string', false, true)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            END IF;
            
            -- SMTP Port
            INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
            VALUES ('email.smtp.port', config_record.smtp_port::text, 'SMTP server port', 'email', 'number', false, true)
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            
            -- SMTP Username
            IF config_record.smtp_username IS NOT NULL THEN
                INSERT INTO public.app_config (key, encrypted_value, description, category, data_type, is_encrypted, is_active)
                VALUES ('email.smtp.username', config_record.smtp_username, 'SMTP authentication username', 'email', 'string', true, true)
                ON CONFLICT (key) DO UPDATE SET encrypted_value = EXCLUDED.encrypted_value, updated_at = now();
            END IF;
            
            -- SMTP Password
            IF config_record.smtp_password IS NOT NULL THEN
                INSERT INTO public.app_config (key, encrypted_value, description, category, data_type, is_encrypted, is_active)
                VALUES ('email.smtp.password', config_record.smtp_password, 'SMTP authentication password', 'email', 'string', true, true)
                ON CONFLICT (key) DO UPDATE SET encrypted_value = EXCLUDED.encrypted_value, updated_at = now();
            END IF;
            
            -- From Email
            IF config_record.smtp_from_email IS NOT NULL THEN
                INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
                VALUES ('email.smtp.from_email', config_record.smtp_from_email, 'Default sender email address', 'email', 'string', false, true)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            END IF;
            
            -- From Name
            IF config_record.smtp_from_name IS NOT NULL THEN
                INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
                VALUES ('email.smtp.from_name', config_record.smtp_from_name, 'Default sender name', 'email', 'string', false, true)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            END IF;
            
            -- TLS Settings
            INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
            VALUES ('email.smtp.use_tls', config_record.smtp_use_tls::text, 'Use TLS encryption for SMTP', 'email', 'boolean', false, true)
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            
            INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
            VALUES ('email.smtp.use_ssl', config_record.smtp_use_ssl::text, 'Use SSL encryption for SMTP', 'email', 'boolean', false, true)
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            
            -- Rate Limiting
            INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
            VALUES ('email.rate_limit.per_hour', config_record.max_emails_per_hour::text, 'Maximum emails per hour', 'email', 'number', false, true)
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
            
            INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active)
            VALUES ('email.rate_limit.per_day', config_record.max_emails_per_day::text, 'Maximum emails per day', 'email', 'number', false, true)
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
        END LOOP;
    END IF;
END
$$;

-- Insert default configuration values (if they don't exist)
INSERT INTO public.app_config (key, value, description, category, data_type, is_public) VALUES
  -- UI Configuration
  ('sidebar.cookie_name', 'sidebar:state', 'Cookie name for sidebar state', 'ui', 'string', true),
  ('sidebar.cookie_max_age', '604800', 'Sidebar cookie max age in seconds (7 days)', 'ui', 'number', true),
  ('sidebar.width', '16rem', 'Default sidebar width', 'ui', 'string', true),
  ('sidebar.width_mobile', '18rem', 'Mobile sidebar width', 'ui', 'string', true),
  ('sidebar.width_icon', '3rem', 'Icon-only sidebar width', 'ui', 'string', true),
  ('sidebar.keyboard_shortcut', 'b', 'Keyboard shortcut for sidebar toggle', 'ui', 'string', true),
  
  -- File Processing Configuration
  ('file.max_size_mb', '50', 'Maximum file size in MB', 'file_processing', 'number', true),
  ('file.allowed_extensions', '["csv","xlsx","xls","pdf","docx","txt"]', 'Allowed file extensions', 'file_processing', 'json', true),
  ('file.processing_timeout_ms', '300000', 'File processing timeout in milliseconds', 'file_processing', 'number', false),
  
  -- Excel Processing Configuration  
  ('excel.auto_size_columns', 'true', 'Auto-size Excel columns on export', 'excel', 'boolean', true),
  ('excel.default_sheet_name', 'Sheet1', 'Default worksheet name', 'excel', 'string', true),
  ('excel.max_column_width', '50', 'Maximum column width for auto-sizing', 'excel', 'number', true),
  
  -- Email Configuration (non-sensitive)
  ('email.default_timeout_ms', '30000', 'Default email sending timeout', 'email', 'number', false),
  ('email.retry_attempts', '3', 'Number of retry attempts for failed emails', 'email', 'number', false),
  ('email.batch_size', '50', 'Maximum emails to process in one batch', 'email', 'number', false),
  
  -- Security Configuration
  ('security.session_timeout_hours', '24', 'User session timeout in hours', 'security', 'number', false),
  ('security.max_login_attempts', '5', 'Maximum login attempts before lockout', 'security', 'number', false),
  ('security.password_min_length', '8', 'Minimum password length', 'security', 'number', true),
  
  -- API Configuration
  ('api.rate_limit_per_minute', '100', 'API rate limit per minute per user', 'api', 'number', false),
  ('api.default_timeout_ms', '30000', 'Default API timeout in milliseconds', 'api', 'number', false),
  
  -- ShareLink Processing Configuration
  ('sharelink.processing_timeout_ms', '30000', 'ShareLink processing timeout', 'sharelink', 'number', false),
  ('sharelink.max_retry_attempts', '3', 'Maximum retry attempts for ShareLink processing', 'sharelink', 'number', false),
  ('sharelink.batch_size', '10', 'Maximum URLs to process in one batch', 'sharelink', 'number', true)

ON CONFLICT (key) DO NOTHING;

-- Row Level Security
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public configs are readable by everyone" ON public.app_config;
DROP POLICY IF EXISTS "Authenticated users can read non-public configs" ON public.app_config;
DROP POLICY IF EXISTS "System admins can manage configs" ON public.app_config;

-- Policies for app_config
CREATE POLICY "Public configs are readable by everyone" ON public.app_config
  FOR SELECT USING (is_public = true);

CREATE POLICY "Authenticated users can read non-public configs" ON public.app_config
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "System admins can manage configs" ON public.app_config
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur 
      JOIN public.roles r ON ur.role_id = r.id 
      WHERE ur.user_id = auth.uid() 
      AND r.name = 'SystemAdmin'
    )
  );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_app_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS app_config_updated_at ON public.app_config;
CREATE TRIGGER app_config_updated_at
  BEFORE UPDATE ON public.app_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_app_config_updated_at();

-- Grant permissions
GRANT SELECT ON public.app_config TO authenticated;
GRANT SELECT ON public.app_config TO anon;
GRANT ALL ON public.app_config TO service_role;

-- Clean up old tables after data migration
DROP TABLE IF EXISTS public.webhook_config CASCADE;
DROP TABLE IF EXISTS public.email_configs CASCADE;

-- Drop related functions that are no longer needed
DROP FUNCTION IF EXISTS public.get_active_email_config();
DROP FUNCTION IF EXISTS public.switch_email_config(UUID);
DROP FUNCTION IF EXISTS public.test_smtp_connection(TEXT, INTEGER, TEXT, TEXT, BOOLEAN);
DROP FUNCTION IF EXISTS public.call_n8n_webhook();

-- Comment on table
COMMENT ON TABLE public.app_config IS 'Unified application configuration settings replacing all separate config tables (webhook_config, email_configs deleted)';
COMMENT ON COLUMN public.app_config.encrypted_value IS 'Encrypted storage for sensitive configuration values like passwords and API keys';
COMMENT ON COLUMN public.app_config.is_public IS 'Whether this configuration can be read by unauthenticated users (for UI settings)';
COMMENT ON COLUMN public.app_config.category IS 'Configuration category: ui, email, webhook, file_processing, excel, security, api, sharelink';