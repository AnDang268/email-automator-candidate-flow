-- Add database settings to support Edge Function calls from triggers
-- This enables the enhanced email trigger to call Edge Functions directly

-- Set database settings for Edge Function integration
-- These settings allow the trigger to call Supabase Edge Functions
-- Note: In production, these should be set via environment variables or Supabase dashboard

-- Add a function to set app settings (if not already exists)
CREATE OR REPLACE FUNCTION public.set_app_setting(setting_name TEXT, setting_value TEXT)
RETURNS VOID AS $$
BEGIN
    PERFORM set_config(setting_name, setting_value, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Set the Supabase URL and anon key for Edge Function calls
-- These are placeholder values that should be replaced with actual values
-- In production, set these via: SELECT set_config('app.supabase_url', 'https://your-project.supabase.co', false);
DO $$
BEGIN
    -- Only set if not already configured
    IF current_setting('app.supabase_url', true) IS NULL THEN
        PERFORM set_config('app.supabase_url', 'https://ujvmswcgshshdmhbwrsj.supabase.co', false);
    END IF;
    
    IF current_setting('app.supabase_anon_key', true) IS NULL THEN
        -- This is a placeholder - replace with your actual anon key
        PERFORM set_config('app.supabase_anon_key', 'your-anon-key-here', false);
    END IF;
END $$;

-- Create a safer version of the trigger that handles Edge Function failures gracefully
CREATE OR REPLACE FUNCTION public.fn_candidate_status_webhook_safe()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    webhook_payload JSONB;
    template_code TEXT;
    active_email_config RECORD;
    email_result JSONB;
    supabase_url TEXT;
    supabase_key TEXT;
BEGIN
    -- Only process when status actually changes
    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
        
        -- Determine template code for the new status
        template_code := CASE NEW.status
            WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
            WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'
            WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE NULL
        END;
        
        -- Send email if we have a valid template and status change
        IF template_code IS NOT NULL THEN
            -- Get candidate info
            SELECT * INTO candidate_record 
            FROM public.candidates 
            WHERE id = NEW.candidate_id;
            
            IF FOUND AND candidate_record.email IS NOT NULL AND candidate_record.email != '' THEN
                -- Get active email configuration
                SELECT * INTO active_email_config 
                FROM public.email_configs 
                WHERE is_active = true 
                LIMIT 1;
                
                -- Create webhook payload
                webhook_payload := jsonb_build_object(
                    'application_id', NEW.id,
                    'candidate_id', NEW.candidate_id,
                    'candidate_name', candidate_record.full_name,
                    'candidate_email', candidate_record.email,
                    'candidate_phone', candidate_record.phone,
                    'old_status', OLD.status,
                    'new_status', NEW.status,
                    'position', NEW.position,
                    'department', NEW.department,
                    'hr_handler', NEW.hr_handler,
                    'interviewer', NEW.interviewer,
                    'interview_date', NEW.interview_date,
                    'interview_location', NEW.interview_location,
                    'salary_offer', NEW.salary_offer,
                    'start_date', NEW.start_date,
                    'decision_reason', NEW.decision_reason,
                    'transition', jsonb_build_object(
                        'from', OLD.status,
                        'to', NEW.status,
                        'timestamp', now()
                    ),
                    'webhook_type', 'candidate_status_email',
                    'email_purpose', 'status_change_notification',
                    'template_code', template_code,
                    'created_by_trigger', true,
                    'email_method', COALESCE(active_email_config.email_method, 'N8N')
                );
                
                -- Route email based on active configuration
                IF active_email_config.email_method = 'DIRECT' THEN
                    RAISE NOTICE 'Using DIRECT email method for application %', NEW.id;
                    
                    -- For DIRECT method, always use webhook queue due to Edge Function limitations in triggers
                    -- The webhook queue processor will handle the direct email sending
                    INSERT INTO public.webhook_queue (
                        table_name, 
                        operation, 
                        payload, 
                        created_at, 
                        processed, 
                        attempts, 
                        max_attempts
                    ) VALUES (
                        'applications',
                        'SEND_EMAIL_DIRECT',
                        webhook_payload,
                        now(),
                        false,
                        0,
                        3
                    );
                    
                    -- Mark email as queued for direct sending
                    UPDATE public.applications 
                    SET 
                        email_template = template_code,
                        auto_processed = false,
                        updated_at = NOW()
                    WHERE id = NEW.id;
                    
                    RAISE NOTICE 'Direct email queued for application %: % -> % (template: %)', 
                        NEW.id, OLD.status, NEW.status, template_code;
                ELSE
                    -- Use N8N webhook method (default)
                    INSERT INTO public.webhook_queue (
                        table_name, 
                        operation, 
                        payload, 
                        created_at, 
                        processed, 
                        attempts, 
                        max_attempts
                    ) VALUES (
                        'applications',
                        'SEND_EMAIL',
                        webhook_payload,
                        now(),
                        false,
                        0,
                        3
                    );
                    
                    -- Mark email as queued (will be updated when actually sent)
                    UPDATE public.applications 
                    SET 
                        email_template = template_code,
                        auto_processed = false,
                        updated_at = NOW()
                    WHERE id = NEW.id;
                    
                    RAISE NOTICE 'N8N email webhook queued for application %: % -> % (template: %)', 
                        NEW.id, OLD.status, NEW.status, template_code;
                END IF;
            ELSE
                RAISE WARNING 'Cannot send email: candidate % has no valid email address', NEW.candidate_id;
            END IF;
        ELSE
            RAISE NOTICE 'No email template for status: % (application: %)', NEW.status, NEW.id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Update the existing trigger to use the safer function
DROP TRIGGER IF EXISTS trigger_candidate_status_webhook ON public.applications;
CREATE TRIGGER trigger_candidate_status_webhook
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_candidate_status_webhook_safe();

-- Add comments
COMMENT ON FUNCTION public.fn_candidate_status_webhook_safe() IS 
'Safe version of candidate status webhook - queues both N8N and DIRECT emails via webhook_queue for reliable processing';

COMMENT ON FUNCTION public.set_app_setting(TEXT, TEXT) IS 
'Helper function to set application-specific database settings';

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.set_app_setting(TEXT, TEXT) TO authenticated;