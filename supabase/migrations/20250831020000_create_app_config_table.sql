-- Create app configuration table to replace hardcoded values
-- This addresses CWE-547 Hardcoded Secret vulnerabilities

CREATE TABLE app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(255) NOT NULL UNIQUE,
  value TEXT,
  encrypted_value TEXT, -- For sensitive values
  description TEXT,
  category VARCHAR(100) DEFAULT 'general',
  data_type VARCHAR(50) DEFAULT 'string', -- string, number, boolean, json
  is_encrypted BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false, -- Can be read by client-side code
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes for performance
CREATE INDEX idx_app_config_key ON app_config(key);
CREATE INDEX idx_app_config_category ON app_config(category);
CREATE INDEX idx_app_config_public ON app_config(is_public) WHERE is_public = true;

-- Row Level Security
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Policies for app_config
CREATE POLICY "Public configs are readable by everyone" ON app_config
  FOR SELECT USING (is_public = true);

CREATE POLICY "Authenticated users can read non-public configs" ON app_config
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "System admins can manage configs" ON app_config
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles ur 
      JOIN roles r ON ur.role_id = r.id 
      WHERE ur.user_id = auth.uid() 
      AND r.name = 'SystemAdmin'
    )
  );

-- Insert default configuration values
INSERT INTO app_config (key, value, description, category, data_type, is_public) VALUES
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
  ('sharelink.batch_size', '10', 'Maximum URLs to process in one batch', 'sharelink', 'number', true);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_app_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER app_config_updated_at
  BEFORE UPDATE ON app_config
  FOR EACH ROW
  EXECUTE FUNCTION update_app_config_updated_at();

-- Comment on table
COMMENT ON TABLE app_config IS 'Application configuration settings to replace hardcoded values and improve security';