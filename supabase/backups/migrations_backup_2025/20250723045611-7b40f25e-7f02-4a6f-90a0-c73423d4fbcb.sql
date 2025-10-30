-- Add frontend read policy for candidate sources to allow unauthenticated access to active sources
CREATE POLICY "frontend_candidate_sources_read" 
ON public.candidate_sources 
FOR SELECT 
USING (is_active = true);