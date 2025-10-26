-- Add anonymous read access to app_config for public configurations
-- This allows the frontend to read config without authentication

-- Allow anonymous users to read PUBLIC configurations only
CREATE POLICY "Anonymous users can read public app_config"
ON public.app_config
FOR SELECT
TO anon
USING (is_public = true);

-- Allow anonymous users to read certain essential configs (even if not marked public)
-- This includes AI providers list and other system configs needed by frontend
CREATE POLICY "Anonymous users can read essential app_config"
ON public.app_config
FOR SELECT
TO anon
USING (
  category IN ('ai', 'system', 'ui') 
  OR key LIKE 'ai.%' 
  OR key = 'ai_providers_list'
  OR key = 'ocr_providers_list'
  OR key LIKE 'supabase.%'
);