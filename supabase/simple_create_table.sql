-- Simple script to create app_config table only
-- Run this first in Supabase Dashboard > SQL Editor

-- Create the app_config table
CREATE TABLE IF NOT EXISTS public.app_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key VARCHAR(255) NOT NULL UNIQUE,
  value TEXT,
  encrypted_value TEXT,
  description TEXT,
  category VARCHAR(100) DEFAULT 'general',
  data_type VARCHAR(50) DEFAULT 'string',
  is_encrypted BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_app_config_key ON public.app_config(key);
CREATE INDEX IF NOT EXISTS idx_app_config_category ON public.app_config(category);
CREATE INDEX IF NOT EXISTS idx_app_config_public ON public.app_config(is_public) WHERE is_public = true;

-- Enable RLS
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Basic policies
CREATE POLICY "Anyone can read public configs" ON public.app_config
  FOR SELECT USING (is_public = true);

CREATE POLICY "Authenticated users can read all configs" ON public.app_config
  FOR SELECT USING (auth.role() = 'authenticated');

-- Insert some basic UI configs
INSERT INTO public.app_config (key, value, description, category, is_public) VALUES
  ('sidebar.width', '16rem', 'Sidebar width', 'ui', true),
  ('sidebar.cookie_name', 'sidebar:state', 'Sidebar cookie name', 'ui', true),
  ('excel.auto_size_columns', 'true', 'Auto-size Excel columns', 'excel', true)
ON CONFLICT (key) DO NOTHING;

-- Grant permissions
GRANT SELECT ON public.app_config TO authenticated;
GRANT SELECT ON public.app_config TO anon;

-- Success message
SELECT '✅ App config table created successfully!' as status;
SELECT COUNT(*) as total_configs FROM public.app_config;