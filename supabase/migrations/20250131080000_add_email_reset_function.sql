-- Add function to reset email status for testing purposes
-- This allows manual reset of email_sent flag to test email sending again

CREATE OR REPLACE FUNCTION public.reset_email_status_for_testing(application_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    app_exists BOOLEAN := false;
BEGIN
    -- Check if application exists
    SELECT EXISTS(SELECT 1 FROM public.applications WHERE id = application_id) INTO app_exists;
    
    IF NOT app_exists THEN
        RAISE EXCEPTION 'Application not found: %', application_id;
    END IF;
    
    -- Reset email status to allow re-sending
    UPDATE public.applications 
    SET 
        email_sent = false,
        email_template = NULL,
        auto_processed = false,
        updated_at = NOW()
    WHERE id = application_id;
    
    RAISE NOTICE 'Email status reset for application % - can now send email again', application_id;
    RETURN true;
    
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Error resetting email status: %', SQLERRM;
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Add comment
COMMENT ON FUNCTION public.reset_email_status_for_testing(UUID) IS 
'Reset email status for testing purposes - allows re-sending emails for the same status';

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.reset_email_status_for_testing(UUID) TO authenticated; 