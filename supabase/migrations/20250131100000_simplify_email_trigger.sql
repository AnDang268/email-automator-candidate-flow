-- Simplify email trigger logic to always send email when status changes
-- Remove the complex conditions that prevent email sending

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
        
        -- Send email if we have a valid template
        IF template_code IS NOT NULL THEN
            -- Get candidate info
            SELECT * INTO candidate_record 
            FROM public.candidates 
            WHERE id = NEW.candidate_id;
            
            IF FOUND AND candidate_record.email IS NOT NULL AND candidate_record.email != '' THEN
                -- Create webhook payload
                webhook_payload := jsonb_build_object(
                    'application_id', NEW.id,
                    'candidate_id', NEW.candidate_id,
                    'candidate_name', candidate_record.full_name,
                    'candidate_email', candidate_record.email,
                    'candidate_phone', candidate_record.phone,
                    'status', NEW.status,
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
                    'created_by_trigger', true
                );
                
                -- Insert into webhook queue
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
                
                -- Mark email as sent with correct template
                UPDATE public.applications 
                SET 
                    email_sent = true,
                    email_template = template_code,
                    auto_processed = true,
                    updated_at = NOW()
                WHERE id = NEW.id;
                
                RAISE NOTICE 'Email webhook created for application %: % -> % (template: %)', 
                    NEW.id, OLD.status, NEW.status, template_code;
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

-- Add comment to document the simplification
COMMENT ON FUNCTION public.fn_candidate_status_webhook() IS 
'Simplified candidate status webhook - always sends email when status changes to INTERVIEW/ACCEPT/REJECT'; 