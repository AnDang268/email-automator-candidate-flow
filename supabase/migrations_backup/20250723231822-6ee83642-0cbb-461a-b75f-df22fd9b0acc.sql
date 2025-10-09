-- Remove unnecessary status change notification trigger 
-- We only need the email automation trigger for status changes
DROP TRIGGER IF EXISTS trigger_notify_status_change ON public.applications;

-- Verify that only essential triggers remain:
-- 1. trigger_auto_email - only fires on status changes for email automation
-- 2. trg_on_update_applications - only fires on status changes for webhook queue  
-- 3. trigger_update_applications_updated_at - updates timestamp on any change (this is fine)

-- Clean up: Remove the notify_application_status_change function as it's no longer needed
DROP FUNCTION IF EXISTS public.notify_application_status_change();