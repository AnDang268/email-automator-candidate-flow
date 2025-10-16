-- Remove duplicate email trigger that causes double emails
-- The applications_status_webhook trigger sends HTTP requests directly
-- while trigger_candidate_status_change uses the webhook queue system
-- We'll keep the webhook queue system as it's more reliable

-- Drop the problematic trigger
DROP TRIGGER IF EXISTS applications_status_webhook ON public.applications;

-- Add comment to document the change
COMMENT ON TABLE public.applications IS 'Applications table with single email trigger (trigger_candidate_status_change) to prevent duplicate emails'; 