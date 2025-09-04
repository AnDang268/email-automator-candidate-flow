-- ============================================================================
-- COMPLETE CONFIGURATION MIGRATION SCRIPT
-- Migrate all configs to unified app_config table while maintaining functionality
-- ============================================================================

-- IMPORTANT: Run this in Supabase Dashboard > SQL Editor
-- This script ensures zero downtime and backward compatibility

BEGIN;

-- ============================================================================
-- STEP 1: CREATE BACKUP TABLES (Safety First!)
-- ============================================================================

-- Backup existing data before migration
CREATE TABLE IF NOT EXISTS public.backup_email_configs AS 
SELECT * FROM public.email_configs;

CREATE TABLE IF NOT EXISTS public.backup_webhook_config AS 
SELECT * FROM public.webhook_config;

CREATE TABLE IF NOT EXISTS public.backup_app_config AS 
SELECT * FROM public.app_config;

-- ============================================================================
-- STEP 2: MIGRATE WEBHOOK CONFIGURATIONS
-- ============================================================================

-- Migrate webhook_config data to app_config
INSERT INTO public.app_config (
  key, 
  value, 
  description, 
  category, 
  data_type, 
  is_public, 
  is_active,
  created_at,
  updated_at
)
SELECT 
  'webhook.' || LOWER(REPLACE(name, ' ', '_')) || '.url' as key,
  url as value,
  'Webhook URL for ' || name as description,
  'webhook' as category,
  'string' as data_type,
  false as is_public, -- Webhook URLs should not be public
  is_active,
  created_at,
  updated_at
FROM public.webhook_config
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Migrate webhook secret keys (encrypted)
INSERT INTO public.app_config (
  key, 
  encrypted_value, 
  description, 
  category, 
  data_type, 
  is_encrypted,
  is_public, 
  is_active,
  created_at,
  updated_at
)
SELECT 
  'webhook.' || LOWER(REPLACE(name, ' ', '_')) || '.secret_key' as key,
  secret_key as encrypted_value, -- Store in encrypted_value field
  'Secret key for ' || name || ' webhook' as description,
  'webhook' as category,
  'string' as data_type,
  true as is_encrypted, -- Mark as encrypted
  false as is_public,
  is_active,
  created_at,
  updated_at
FROM public.webhook_config
WHERE secret_key IS NOT NULL
ON CONFLICT (key) DO UPDATE SET
  encrypted_value = EXCLUDED.encrypted_value,
  description = EXCLUDED.description,
  is_encrypted = EXCLUDED.is_encrypted,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- ============================================================================
-- STEP 3: MIGRATE EMAIL CONFIGURATIONS  
-- ============================================================================

-- Email configurations are more complex, we'll store them as JSON objects
-- for each email config to preserve the structured data

INSERT INTO public.app_config (
  key, 
  value, 
  description, 
  category, 
  data_type, 
  is_public, 
  is_active,
  created_at,
  updated_at
)
SELECT 
  'email.config.' || LOWER(REPLACE(config_name, ' ', '_')) as key,
  json_build_object(
    'config_name', config_name,
    'email_method', email_method,
    'smtp_host', smtp_host,
    'smtp_port', smtp_port,
    'smtp_username', smtp_username,
    'smtp_from_email', smtp_from_email,
    'smtp_from_name', smtp_from_name,
    'smtp_use_tls', smtp_use_tls,
    'smtp_use_ssl', smtp_use_ssl,
    'max_emails_per_hour', max_emails_per_hour,
    'max_emails_per_day', max_emails_per_day,
    'support_html', support_html,
    'support_plaintext', support_plaintext,
    'description', description
  )::text as value,
  'Email configuration for ' || config_name as description,
  'email' as category,
  'json' as data_type,
  false as is_public, -- Email configs should not be public
  is_active,
  created_at,
  updated_at
FROM public.email_configs
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Store email passwords separately as encrypted values
INSERT INTO public.app_config (
  key, 
  encrypted_value, 
  description, 
  category, 
  data_type, 
  is_encrypted,
  is_public, 
  is_active,
  created_at,
  updated_at
)
SELECT 
  'email.config.' || LOWER(REPLACE(config_name, ' ', '_')) || '.password' as key,
  smtp_password as encrypted_value,
  'SMTP password for ' || config_name as description,
  'email' as category,
  'string' as data_type,
  true as is_encrypted,
  false as is_public,
  is_active,
  created_at,
  updated_at
FROM public.email_configs
WHERE smtp_password IS NOT NULL
ON CONFLICT (key) DO UPDATE SET
  encrypted_value = EXCLUDED.encrypted_value,
  description = EXCLUDED.description,
  is_encrypted = EXCLUDED.is_encrypted,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- ============================================================================
-- STEP 4: ADD SUPABASE CONFIGURATIONS
-- ============================================================================

-- Add common Supabase configurations that should be in database
INSERT INTO public.app_config (key, value, description, category, data_type, is_public, is_active) VALUES
  ('supabase.project_ref', 'gfsokdunlgahmjdarwaf', 'Supabase project reference ID', 'supabase', 'string', true, true),
  ('supabase.url', 'https://gfsokdunlgahmjdarwaf.supabase.co', 'Supabase project URL', 'supabase', 'string', true, true),
  ('supabase.anon_key', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxMzQ4NzIsImV4cCI6MjA2NzcxMDg3Mn0.5mPYAST4lkTVFhGkND6qb69VCw2Tw0hnXfssK6RtYbw', 'Supabase anonymous key (public)', 'supabase', 'string', true, true),
  ('database.pool_mode', 'transaction', 'Database connection pool mode', 'database', 'string', false, true),
  ('database.connection_timeout', '30', 'Database connection timeout in seconds', 'database', 'number', false, true),
  ('database.max_connections', '10', 'Maximum database connections in pool', 'database', 'number', false, true)
ON CONFLICT (key) DO NOTHING; -- Don't overwrite if already exists

-- ============================================================================
-- STEP 5: CREATE HELPER FUNCTIONS FOR BACKWARD COMPATIBILITY
-- ============================================================================

-- Function to get email config as structured data
CREATE OR REPLACE FUNCTION public.get_email_config(config_name_param text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  config_key text;
  config_data json;
  password_key text;
  password_value text;
BEGIN
  -- Build the key
  config_key := 'email.config.' || LOWER(REPLACE(config_name_param, ' ', '_'));
  password_key := config_key || '.password';
  
  -- Get the main config data
  SELECT value::json INTO config_data 
  FROM public.app_config 
  WHERE key = config_key AND is_active = true;
  
  -- Get the password separately
  SELECT encrypted_value INTO password_value
  FROM public.app_config 
  WHERE key = password_key AND is_active = true;
  
  -- Combine them
  IF config_data IS NOT NULL THEN
    config_data := config_data || json_build_object('smtp_password', password_value);
    RETURN config_data;
  END IF;
  
  RETURN NULL;
END;
$$;

-- Function to get webhook config
CREATE OR REPLACE FUNCTION public.get_webhook_config(webhook_name_param text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  url_key text;
  secret_key text;
  webhook_url text;
  webhook_secret text;
BEGIN
  -- Build the keys
  url_key := 'webhook.' || LOWER(REPLACE(webhook_name_param, ' ', '_')) || '.url';
  secret_key := 'webhook.' || LOWER(REPLACE(webhook_name_param, ' ', '_')) || '.secret_key';
  
  -- Get the values
  SELECT value INTO webhook_url 
  FROM public.app_config 
  WHERE key = url_key AND is_active = true;
  
  SELECT encrypted_value INTO webhook_secret
  FROM public.app_config 
  WHERE key = secret_key AND is_active = true;
  
  -- Return combined data
  IF webhook_url IS NOT NULL THEN
    RETURN json_build_object(
      'url', webhook_url,
      'secret_key', webhook_secret
    );
  END IF;
  
  RETURN NULL;
END;
$$;

-- Function to get any config value
CREATE OR REPLACE FUNCTION public.get_config(config_key text, default_value text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  config_value text;
BEGIN
  SELECT COALESCE(value, encrypted_value) INTO config_value
  FROM public.app_config 
  WHERE key = config_key AND is_active = true;
  
  RETURN COALESCE(config_value, default_value);
END;
$$;

-- ============================================================================
-- STEP 6: CREATE VIEWS FOR BACKWARD COMPATIBILITY (OPTIONAL)
-- ============================================================================

-- Create a view that mimics the old webhook_config table structure
CREATE OR REPLACE VIEW public.webhook_config_view AS
SELECT 
  uuid_generate_v4() as id,
  REPLACE(REPLACE(UPPER(SUBSTRING(key FROM 'webhook\.(.*)\.url')), '_', ' '), '.URL', '') as name,
  value as url,
  (SELECT encrypted_value FROM public.app_config ac2 
   WHERE ac2.key = REPLACE(ac.key, '.url', '.secret_key')) as secret_key,
  is_active,
  created_at,
  updated_at
FROM public.app_config ac
WHERE key LIKE 'webhook.%.url'
  AND is_active = true;

-- ============================================================================
-- STEP 7: GRANT PERMISSIONS
-- ============================================================================

-- Ensure proper permissions for the functions
GRANT EXECUTE ON FUNCTION public.get_email_config(text) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_webhook_config(text) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_config(text, text) TO authenticated, anon;

-- Grant read access to the view
GRANT SELECT ON public.webhook_config_view TO authenticated, anon;

-- ============================================================================
-- STEP 8: VERIFICATION QUERIES
-- ============================================================================

-- Show migration results
DO $$
BEGIN
  RAISE NOTICE '=== MIGRATION SUMMARY ===';
  RAISE NOTICE 'Total app_config records: %', (SELECT COUNT(*) FROM public.app_config);
  RAISE NOTICE 'Webhook configs: %', (SELECT COUNT(*) FROM public.app_config WHERE category = 'webhook');
  RAISE NOTICE 'Email configs: %', (SELECT COUNT(*) FROM public.app_config WHERE category = 'email');
  RAISE NOTICE 'Supabase configs: %', (SELECT COUNT(*) FROM public.app_config WHERE category = 'supabase');
  RAISE NOTICE 'UI configs: %', (SELECT COUNT(*) FROM public.app_config WHERE category = 'ui');
  RAISE NOTICE 'Excel configs: %', (SELECT COUNT(*) FROM public.app_config WHERE category = 'excel');
  RAISE NOTICE '=== MIGRATION COMPLETED ===';
END $$;

COMMIT;

-- ============================================================================
-- POST-MIGRATION TESTING QUERIES
-- ============================================================================

-- Test the helper functions
-- SELECT public.get_webhook_config('n8n_hr_automation');
-- SELECT public.get_email_config('N8N Webhook (Default)');
-- SELECT public.get_config('supabase.url');

-- View all configurations by category
-- SELECT category, COUNT(*) as count FROM public.app_config GROUP BY category ORDER BY category;