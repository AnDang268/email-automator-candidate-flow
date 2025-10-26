-- Script to fix RLS policies via direct database connection
-- Run this in Supabase SQL Editor or via psql

-- Allow anonymous users to read AI configuration (non-sensitive data)
CREATE POLICY IF NOT EXISTS "Anonymous can read AI configuration"
ON public.app_config
FOR SELECT
TO anon
USING (
  -- Allow reading AI providers list (public data)
  key = 'ai_providers_list'
  OR key = 'ai.active_provider'
  OR key = 'ocr_providers_list'
  -- Allow reading other public configurations
  OR is_public = true
);

-- Verify the policy was created
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'app_config' AND policyname = 'Anonymous can read AI configuration';