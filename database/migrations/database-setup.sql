-- 🗄️ Complete Database Setup for HR Automation System
-- This script creates all required tables, functions, and policies

-- ============================================================================
-- 1. CANDIDATES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS candidates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text,
  position text,
  status text DEFAULT 'NEW' CHECK (status IN ('NEW', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED')),
  source text,
  notes text,
  resume_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view candidates" ON candidates FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can create candidates" ON candidates FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update candidates" ON candidates FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Users can delete candidates" ON candidates FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- 2. EMAIL_LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS email_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_email text NOT NULL,
  subject text NOT NULL,
  email_body text,
  status text DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'BOUNCED')),
  sent_at timestamptz,
  template_used text,
  template_variables_complete boolean DEFAULT false,
  error_message text,
  message_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view email logs" ON email_logs FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can create email logs" ON email_logs FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update email logs" ON email_logs FOR UPDATE USING (auth.role() = 'authenticated');

-- ============================================================================
-- 3. NETWORK_DEVICES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS network_devices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  location text NOT NULL,
  ip_address text NOT NULL,
  admin_username text NOT NULL,
  admin_password text NOT NULL,
  wifi_name text NOT NULL,
  wifi_password text NOT NULL,
  isp_provider text NOT NULL,
  service_package text,
  device_type text NOT NULL,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'OFFLINE')),
  monthly_cost numeric,
  installation_date date,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE network_devices ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view network devices" ON network_devices FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can create network devices" ON network_devices FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = created_by);
CREATE POLICY "Users can update network devices" ON network_devices FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Users can delete network devices" ON network_devices FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- 4. BASIC_ASSETS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS basic_assets (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  asset_code text UNIQUE NOT NULL,
  asset_name text NOT NULL,
  description text,
  category text NOT NULL,
  department text NOT NULL,
  location text,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'RETIRED', 'LOST', 'DAMAGED', 'DISPOSED', 'TRANSFERRED', 'RESERVED')),
  condition text NOT NULL DEFAULT 'GOOD' CHECK (condition IN ('NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'BROKEN')),
  purchase_date date,
  purchase_price numeric,
  assigned_to text,
  manufacturer text,
  model text,
  serial_number text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE basic_assets ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view basic assets" ON basic_assets FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can create basic assets" ON basic_assets FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = created_by);
CREATE POLICY "Users can update basic assets" ON basic_assets FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Users can delete basic assets" ON basic_assets FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- 5. APP_CONFIG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_config (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  config_key text UNIQUE NOT NULL,
  config_value jsonb NOT NULL,
  config_type text NOT NULL DEFAULT 'string' CHECK (config_type IN ('string', 'number', 'boolean', 'json', 'array')),
  description text,
  is_encrypted boolean DEFAULT false,
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view public app config" ON app_config FOR SELECT USING (is_public = true OR auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can manage app config" ON app_config FOR ALL USING (auth.role() = 'authenticated');

-- ============================================================================
-- 6. HELPER FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql' SET search_path = public, pg_temp;

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_candidates_updated_at ON candidates;
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_logs_updated_at ON email_logs;
CREATE TRIGGER update_email_logs_updated_at BEFORE UPDATE ON email_logs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_network_devices_updated_at ON network_devices;
CREATE TRIGGER update_network_devices_updated_at BEFORE UPDATE ON network_devices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_basic_assets_updated_at ON basic_assets;
CREATE TRIGGER update_basic_assets_updated_at BEFORE UPDATE ON basic_assets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_config_updated_at ON app_config;
CREATE TRIGGER update_app_config_updated_at BEFORE UPDATE ON app_config FOR EACH ROW EXECUTE FUNCTION update_app_config_updated_at_column();

-- ============================================================================
-- 7. RPC FUNCTIONS FOR APPLICATION
-- ============================================================================

-- Function to execute SQL (for migrations)
CREATE OR REPLACE FUNCTION exec_sql(sql_query text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  EXECUTE sql_query;
  RETURN json_build_object('success', true, 'message', 'SQL executed successfully');
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'message', SQLERRM);
END;
$$;

-- Function to create network devices table (for backward compatibility)
CREATE OR REPLACE FUNCTION create_network_devices_table()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Table already exists, just return success
  RETURN json_build_object('success', true, 'message', 'Network devices table is ready');
END;
$$;

-- ============================================================================
-- 8. SAMPLE DATA (Optional)
-- ============================================================================

-- Insert sample app config
INSERT INTO app_config (config_key, config_value, config_type, description, is_public)
VALUES 
  ('app_name', '"HR Automation System"', 'string', 'Application name', true),
  ('app_version', '"1.0.0"', 'string', 'Application version', true),
  ('maintenance_mode', 'false', 'boolean', 'Maintenance mode status', true)
ON CONFLICT (config_key) DO NOTHING;

-- ============================================================================
-- GRANTS
-- ============================================================================

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Grant specific RPC functions
GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_network_devices_table() TO authenticated;
GRANT EXECUTE ON FUNCTION update_updated_at_column() TO authenticated;

-- ============================================================================
-- COMPLETION
-- ============================================================================

SELECT 'Database setup completed successfully! All tables, functions, and policies are ready.' as status;