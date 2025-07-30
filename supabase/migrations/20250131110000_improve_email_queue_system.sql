-- Improve email queue system based on user requirements
-- 1. Always insert to queue when status changes
-- 2. Update email_sent = true when email is sent successfully
-- 3. Prevent status changes for ACCEPT applications

-- Step 1: Update the email trigger function to always insert to queue
CREATE OR REPLACE FUNCTION public.fn_candidate_status_webhook()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    webhook_payload JSONB;
    template_code TEXT;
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
        
        -- Always insert to queue if we have a valid template
        IF template_code IS NOT NULL THEN
            -- Get candidate info
            SELECT * INTO candidate_record 
            FROM public.candidates 
            WHERE id = NEW.candidate_id;
            
            IF FOUND AND candidate_record.email IS NOT NULL AND candidate_record.email != '' THEN
                -- Create webhook payload with old and new status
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
                    'updated_at', now()
                );
                
                -- Insert into webhook queue (always insert, don't check email_sent)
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
                
                -- Update template but DON'T set email_sent = true yet
                -- email_sent will be set to true when email is actually sent
                UPDATE public.applications 
                SET 
                    email_template = template_code,
                    auto_processed = false,  -- Will be set to true when email is sent
                    updated_at = NOW()
                WHERE id = NEW.id;
                
                RAISE NOTICE 'Email webhook queued for application %: % -> % (template: %)', 
                    NEW.id, OLD.status, NEW.status, template_code;
            ELSE
                RAISE WARNING 'Cannot queue email: candidate % has no valid email address', NEW.candidate_id;
            END IF;
        ELSE
            RAISE NOTICE 'No email template for status: % (application: %)', NEW.status, NEW.id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Step 2: Create function to mark email as sent (called by n8n after successful email)
CREATE OR REPLACE FUNCTION public.mark_email_sent(application_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    app_exists BOOLEAN := false;
BEGIN
    -- Check if application exists
    SELECT EXISTS(SELECT 1 FROM public.applications WHERE id = application_id) INTO app_exists;
    
    IF NOT app_exists THEN
        RAISE EXCEPTION 'Application not found: %', application_id;
    END IF;
    
    -- Mark email as sent
    UPDATE public.applications 
    SET 
        email_sent = true,
        auto_processed = true,
        updated_at = NOW()
    WHERE id = application_id;
    
    RAISE NOTICE 'Email marked as sent for application %', application_id;
    RETURN true;
    
EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Error marking email as sent: %', SQLERRM;
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Step 3: Create function to prevent status changes for ACCEPT applications
CREATE OR REPLACE FUNCTION public.prevent_accept_status_change()
RETURNS trigger AS $$
BEGIN
    -- If trying to change status of an ACCEPT application, prevent it
    IF OLD.status = 'ACCEPT' AND NEW.status != 'ACCEPT' THEN
        RAISE EXCEPTION 'Cannot change status of ACCEPT application. Application ID: %, Current status: %, Attempted status: %', 
            NEW.id, OLD.status, NEW.status;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Step 4: Create trigger to prevent ACCEPT status changes
DROP TRIGGER IF EXISTS trigger_prevent_accept_status_change ON public.applications;
CREATE TRIGGER trigger_prevent_accept_status_change
    BEFORE UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_accept_status_change();

-- Step 5: Add comments for documentation
COMMENT ON FUNCTION public.fn_candidate_status_webhook() IS 
'Enhanced candidate status webhook - always queues email when status changes to INTERVIEW/ACCEPT/REJECT';

COMMENT ON FUNCTION public.mark_email_sent(UUID) IS 
'Mark email as sent for an application - called by n8n after successful email delivery';

COMMENT ON FUNCTION public.prevent_accept_status_change() IS 
'Prevent status changes for applications that have been ACCEPTED';

-- Step 6: Grant permissions
GRANT EXECUTE ON FUNCTION public.mark_email_sent(UUID) TO authenticated; 