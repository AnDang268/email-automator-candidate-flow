-- Fix missing email automation trigger
-- The auto_email_trigger function exists but was never attached to the applications table

-- Drop any existing trigger first (in case it exists with different name)
DROP TRIGGER IF EXISTS trigger_auto_email ON public.applications;
DROP TRIGGER IF EXISTS trigger_email_automation ON public.applications;
DROP TRIGGER IF EXISTS auto_email_trigger_applications ON public.applications;

-- Create the missing trigger to attach auto_email_trigger function to applications table
CREATE TRIGGER trigger_auto_email
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_email_trigger();

-- Add comment to document the fix
COMMENT ON TRIGGER trigger_auto_email ON public.applications IS 
'Triggers email automation when application status changes. Fixed missing trigger attachment.';