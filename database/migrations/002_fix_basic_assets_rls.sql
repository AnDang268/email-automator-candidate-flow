-- Fix RLS policies for basic_assets table
-- This migration ensures authenticated users can perform all operations

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to manage assets" ON public.basic_assets;
DROP POLICY IF EXISTS "Allow authenticated users full access" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.basic_assets;
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON public.basic_assets;

-- Create new comprehensive policies
-- Allow SELECT for authenticated and anon users
CREATE POLICY "Enable read access for authenticated users" ON public.basic_assets
  FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'anon');

-- Allow INSERT for authenticated users
CREATE POLICY "Enable insert for authenticated users" ON public.basic_assets
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' OR auth.role() = 'anon');

-- Allow UPDATE for authenticated users
CREATE POLICY "Enable update for authenticated users" ON public.basic_assets
  FOR UPDATE
  USING (auth.role() = 'authenticated' OR auth.role() = 'anon')
  WITH CHECK (auth.role() = 'authenticated' OR auth.role() = 'anon');

-- Allow DELETE for authenticated users
CREATE POLICY "Enable delete for authenticated users" ON public.basic_assets
  FOR DELETE
  USING (auth.role() = 'authenticated' OR auth.role() = 'anon');

-- Grant necessary permissions
GRANT ALL ON public.basic_assets TO authenticated;
GRANT ALL ON public.basic_assets TO anon;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Verify RLS is enabled
ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.basic_assets IS 'Basic assets management table with RLS policies allowing authenticated and anon users full access';
