-- Allow anonymous users to read AI configuration
CREATE POLICY "Anonymous users can read AI config" 
ON public.app_config FOR SELECT TO anon 
USING (category = 'ai' AND key IN ('ai_providers_list', 'ai.active_provider'));