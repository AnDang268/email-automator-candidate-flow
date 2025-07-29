-- Fix for interview to accept status transition issue
-- This addresses the problem where status changes from INTERVIEW to ACCEPT 
-- don't trigger email automation or update the application status properly

-- 1. Ensure webhook_queue constraint allows all required operations
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 
    'UPDATE', 
    'DELETE', 
    'SEND_EMAIL',
    'SEND_ACTIVATION_EMAIL',
    'SEND_PASSWORD_RESET',
    'SEND_FORGOT_PASSWORD',
    'SEND_PASSWORD',
    'SEND_WELCOME',
    'UPDATE_STATUS'
));

-- 2. Fix the auto_email_trigger function with robust logic
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    should_send_email BOOLEAN := false;
    webhook_id UUID;
BEGIN
    -- Enhanced logging for debugging (only if debug enabled)
    IF current_setting('log_min_messages', true) = 'debug1' THEN
        RAISE NOTICE 'auto_email_trigger fired: OLD.status=%, NEW.status=%, OLD.email_sent=%, NEW.email_sent=%', 
            OLD.status, NEW.status, OLD.email_sent, NEW.email_sent;
    END IF;
    
    -- Validate status transition
    IF NOT validate_status_transition(OLD.status, NEW.status) THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status
            USING HINT = 'Check allowed status transitions in validate_status_transition function';
    END IF;
    
    -- Determine if email should be sent (fixed logic)
    should_send_email := (
        -- Status must actually change
        OLD.status IS DISTINCT FROM NEW.status AND 
        -- Must be one of the email-triggering statuses
        NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
        -- Email must not have been sent yet (robust null check)
        (NEW.email_sent IS NULL OR NEW.email_sent = false)
    );
    
    IF should_send_email THEN
        -- Get candidate info with validation
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
        IF NOT FOUND THEN
            RAISE WARNING 'Candidate not found for application %, skipping email', NEW.id;
            RETURN NEW;
        END IF;
        
        IF candidate_record.email IS NULL OR candidate_record.email = '' THEN
            RAISE WARNING 'Cannot send email: candidate % has no email address', NEW.candidate_id;
            RETURN NEW;
        END IF;
        
        -- Determine template based on status
        template_code := CASE NEW.status
            WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
            WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
            WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE NULL
        END;
        
        IF template_code IS NULL THEN
            RAISE WARNING 'No template defined for status %, skipping email', NEW.status;
            RETURN NEW;
        END IF;
        
        -- Insert into webhook queue with comprehensive payload
        INSERT INTO public.webhook_queue (
            table_name, operation, payload, created_at, processed, attempts, max_attempts
        ) VALUES (
            'email_automation',
            'SEND_EMAIL', 
            jsonb_build_object(
                'application_id', NEW.id,
                'candidate_id', NEW.candidate_id,
                'candidate_email', candidate_record.email,
                'candidate_name', candidate_record.full_name,
                'template_code', template_code,
                'status', NEW.status,
                'position', NEW.position,
                'department', NEW.department,
                'hr_handler', NEW.hr_handler,
                'interview_date', NEW.interview_date,
                'interview_location', NEW.interview_location,
                'interviewer', NEW.interviewer,
                'interview_type', NEW.interview_type,
                'salary_offer', NEW.salary_offer,
                'start_date', NEW.start_date,
                'decision_reason', NEW.decision_reason,
                'transition', jsonb_build_object(
                    'from', OLD.status,
                    'to', NEW.status,
                    'timestamp', NOW()
                ),
                'webhook_type', 'candidate_email',
                'n8n_webhook_trigger', true,
                'created_at', NOW()
            ),
            NOW(),
            false,
            0,
            3
        ) RETURNING id INTO webhook_id;
        
        -- Update application email flags in same transaction to prevent race conditions
        UPDATE public.applications 
        SET 
            email_sent = true,
            email_template = template_code,
            auto_processed = true,
            updated_at = NOW()
        WHERE id = NEW.id;
        
        -- Log the action for audit trail
        INSERT INTO public.hr_actions (
            application_id, action_type, old_value, new_value,
            performed_by, performed_at, source, metadata
        ) VALUES (
            NEW.id, 'STATUS_CHANGE', OLD.status, NEW.status,
            'SYSTEM', NOW(), 'auto_email_trigger',
            jsonb_build_object(
                'email_queued', true,
                'template_code', template_code,
                'candidate_email', candidate_record.email,
                'webhook_queue_id', webhook_id,
                'timestamp', NOW()
            )
        );
        
        -- Success notification
        RAISE NOTICE 'Email queued successfully for candidate % (%) with template %, webhook_id=%', 
            candidate_record.full_name, candidate_record.email, template_code, webhook_id;
    ELSE
        -- Log why email was not sent
        IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
            RAISE NOTICE 'No email sent: status unchanged (%))', NEW.status;
        ELSIF NEW.status NOT IN ('INTERVIEW', 'ACCEPT', 'REJECT') THEN
            RAISE NOTICE 'No email sent: status % does not require email', NEW.status;
        ELSIF NEW.email_sent = true THEN
            RAISE NOTICE 'No email sent: email already sent for application %', NEW.id;
        END IF;
    END IF;
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Enhanced error handling - log but don't fail the update
        RAISE WARNING 'Error in auto_email_trigger for application %: %, SQLSTATE: %', 
            NEW.id, SQLERRM, SQLSTATE;
        RAISE WARNING 'Trigger context: OLD.status=%, NEW.status=%, candidate_id=%', 
            OLD.status, NEW.status, NEW.candidate_id;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 3. Ensure trigger is properly attached (recreate to be safe)
DROP TRIGGER IF EXISTS trigger_auto_email ON public.applications;
CREATE TRIGGER trigger_auto_email
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_email_trigger();

-- 4. Create debugging function to test specific transitions
CREATE OR REPLACE FUNCTION debug_status_transition(
    application_id_input UUID,
    new_status_input TEXT
)
RETURNS TABLE(
    step TEXT,
    status TEXT,
    message TEXT,
    details JSONB
) AS $$
DECLARE
    app_record RECORD;
    candidate_record RECORD;
BEGIN
    -- Get application record
    SELECT * INTO app_record
    FROM applications 
    WHERE id = application_id_input;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT 'ERROR', 'FAILED', 'Application not found', jsonb_build_object('application_id', application_id_input);
        RETURN;
    END IF;
    
    -- Get candidate record
    SELECT * INTO candidate_record
    FROM candidates 
    WHERE id = app_record.candidate_id;
    
    -- Return current state
    RETURN QUERY SELECT 'CURRENT_STATE', 'INFO', 'Current application state', 
        jsonb_build_object(
            'application_id', app_record.id,
            'current_status', app_record.status,
            'email_sent', app_record.email_sent,
            'auto_processed', app_record.auto_processed,
            'candidate_email', candidate_record.email
        );
    
    -- Test transition validation
    IF validate_status_transition(app_record.status, new_status_input) THEN
        RETURN QUERY SELECT 'VALIDATION', 'SUCCESS', 'Status transition is valid', 
            jsonb_build_object('from', app_record.status, 'to', new_status_input);
    ELSE
        RETURN QUERY SELECT 'VALIDATION', 'FAILED', 'Status transition is invalid', 
            jsonb_build_object('from', app_record.status, 'to', new_status_input);
        RETURN;
    END IF;
    
    -- Test email conditions
    IF new_status_input IN ('INTERVIEW', 'ACCEPT', 'REJECT') THEN
        IF candidate_record.email IS NOT NULL AND candidate_record.email != '' THEN
            RETURN QUERY SELECT 'EMAIL_CHECK', 'SUCCESS', 'Email conditions met', 
                jsonb_build_object('candidate_email', candidate_record.email, 'template_required', true);
        ELSE
            RETURN QUERY SELECT 'EMAIL_CHECK', 'WARNING', 'No email address found', 
                jsonb_build_object('candidate_id', app_record.candidate_id);
        END IF;
    ELSE
        RETURN QUERY SELECT 'EMAIL_CHECK', 'INFO', 'Status does not require email', 
            jsonb_build_object('status', new_status_input);
    END IF;
    
    RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 5. Grant permissions
GRANT EXECUTE ON FUNCTION debug_status_transition(UUID, TEXT) TO authenticated;

-- 6. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_applications_status_email 
ON public.applications(status, email_sent) WHERE status IN ('INTERVIEW', 'ACCEPT', 'REJECT');

-- 7. Verification query
SELECT 
    'VERIFICATION' as step,
    'SUCCESS' as status,
    'Migration completed successfully' as message,
    jsonb_build_object(
        'trigger_exists', (SELECT count(*) FROM pg_trigger WHERE tgname = 'trigger_auto_email'),
        'function_exists', (SELECT count(*) FROM pg_proc WHERE proname = 'auto_email_trigger'),
        'constraint_updated', (SELECT count(*) FROM pg_constraint WHERE conname = 'webhook_queue_operation_check')
    ) as details;