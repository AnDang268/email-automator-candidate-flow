-- Fix RLS policies for proper authentication-based access
-- Solution: Allow reading only PUBLIC configs for anonymous, require auth for sensitive configs

-- Allow anonymous users to read ONLY public configurations
CREATE POLICY "Anonymous can read public configs only"
ON public.app_config
FOR SELECT
TO anon
USING (
  -- Only allow reading configs explicitly marked as public
  is_public = true
);

-- Mark AI providers list as public (non-sensitive metadata)
UPDATE public.app_config 
SET is_public = true 
WHERE key IN ('ai_providers_list', 'ai.active_provider', 'ocr_providers_list');

-- Ensure other sensitive AI configs remain private
UPDATE public.app_config 
SET is_public = false 
WHERE key LIKE 'ai.%.api_key' OR key LIKE 'ai.%.apikey';