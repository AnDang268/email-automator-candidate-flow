-- =============================================================================
-- MIGRATION: Add anonymous access to app_config for public configurations  
-- DATE: 2025-10-26
-- REASON: Frontend needs to read AI providers list and other public configs
-- without authentication. Current RLS only allows authenticated users.
-- =============================================================================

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

-- =============================================================================
-- MIGRATION COMPLETE
-- Anonymous users can now read:
-- 1. Any config with is_public = true
-- 2. AI/system/UI category configs  
-- 3. AI providers list and OCR providers list
-- 4. Supabase configuration
-- =============================================================================