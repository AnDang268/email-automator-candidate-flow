-- Fix app_config table RLS policies to allow frontend access

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Public configs are readable by everyone" ON public.app_config;
DROP POLICY IF EXISTS "Authenticated users can read configs" ON public.app_config;
DROP POLICY IF EXISTS "Authenticated users can manage configs" ON public.app_config;

-- Create more permissive policies for app_config access
-- Allow public read access to public configs
CREATE POLICY "Allow public read access to public configs" ON public.app_config
  FOR SELECT USING (is_public = true);

-- Allow authenticated users to read all configs
CREATE POLICY "Allow authenticated users full read access" ON public.app_config
  FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to manage configs
CREATE POLICY "Allow authenticated users to manage configs" ON public.app_config
  FOR ALL USING (auth.role() = 'authenticated');

-- Allow service role full access (for server-side operations)
CREATE POLICY "Allow service role full access" ON public.app_config
  FOR ALL USING (auth.role() = 'service_role');

-- Ensure anon users can at least read public configs
CREATE POLICY "Allow anon users to read public configs" ON public.app_config
  FOR SELECT USING (
    auth.role() = 'anon' AND is_public = true
  );

-- Grant necessary permissions to authenticated and anon roles
GRANT SELECT ON public.app_config TO authenticated;
GRANT SELECT ON public.app_config TO anon;
GRANT ALL ON public.app_config TO authenticated;

-- Add comment
COMMENT ON TABLE public.app_config IS 'Application configuration table with RLS policies allowing frontend access';