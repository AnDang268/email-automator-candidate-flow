-- Fix Email Automation Logic - Comprehensive Update
-- Addresses issues with status update workflow and email triggering

-- 1. Create status transition validation function
CREATE OR REPLACE FUNCTION validate_status_transition(old_status TEXT, new_status TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN CASE 
        -- New application (no previous status)
        WHEN old_status IS NULL AND new_status = 'PENDING' THEN true
        -- From PENDING 
        WHEN old_status = 'PENDING' AND new_status IN ('INTERVIEW', 'REJECT') THEN true
        -- From INTERVIEW
        WHEN old_status = 'INTERVIEW' AND new_status IN ('ACCEPT', 'REJECT') THEN true
        -- Same status (field updates)
        WHEN old_status = new_status THEN true
        -- Backward transitions (for corrections)
        WHEN old_status = 'INTERVIEW' AND new_status = 'PENDING' THEN true
        WHEN old_status IN ('ACCEPT', 'REJECT') AND new_status = 'INTERVIEW' THEN true
        ELSE false
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 2. Enhanced auto_email_trigger with better logic and error handling
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    should_send_email BOOLEAN := false;
    webhook_id UUID;
BEGIN
    -- Log trigger execution for debugging (only in development)
    IF current_setting('log_min_messages', true) = 'debug1' THEN
        RAISE NOTICE 'auto_email_trigger: OLD.status=%, NEW.status=%, email_sent=%', 
            OLD.status, NEW.status, NEW.email_sent;
    END IF;
    
    -- Validate status transition
    IF NOT validate_status_transition(OLD.status, NEW.status) THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status;
    END IF;
    
    -- Determine if email should be sent
    should_send_email := (
        OLD.status IS DISTINCT FROM NEW.status AND 
        NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
        (NEW.email_sent IS NULL OR NEW.email_sent = false)
    );
    
    IF should_send_email THEN
        -- Get candidate info
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
        IF NOT FOUND THEN
            RAISE WARNING 'Candidate not found for application %', NEW.id;
            RETURN NEW;
        END IF;
        
        IF candidate_record.email IS NULL OR candidate_record.email = '' THEN
            RAISE WARNING 'Cannot send email: candidate % has no email address', NEW.candidate_id;
            RETURN NEW;
        END IF;
        
        -- Determine template
        template_code := CASE NEW.status
            WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
            WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
            WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
        END;
        
        -- Insert into webhook queue
        INSERT INTO public.webhook_queue (
            table_name, operation, payload, created_at, processed, attempts, max_attempts
        ) VALUES (
            'email_automation',
            'SEND_EMAIL', 
            jsonb_build_object(
                'application_id', NEW.id,
                'candidate_email', candidate_record.email,
                'candidate_name', candidate_record.full_name,
                'template_code', template_code,
                'status', NEW.status,
                'position', NEW.position,
                'department', NEW.department,
                'interview_date', NEW.interview_date,
                'interview_location', NEW.interview_location,
                'interviewer', NEW.interviewer,
                'interview_type', NEW.interview_type,
                'salary_offer', NEW.salary_offer,
                'decision_reason', NEW.decision_reason,
                'transition', jsonb_build_object(
                    'from', OLD.status,
                    'to', NEW.status,
                    'timestamp', NOW()
                ),
                'webhook_type', 'candidate_email',
                'n8n_webhook_trigger', true
            ),
            NOW(),
            false,
            0,
            3
        ) RETURNING id INTO webhook_id;
        
        -- Update application to mark email as queued (in same transaction)
        -- This prevents race conditions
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
                'webhook_queue_id', webhook_id
            )
        );
        
        IF current_setting('log_min_messages', true) = 'debug1' THEN
            RAISE NOTICE 'Email queued for candidate % with template %, webhook_id=%', 
                candidate_record.email, template_code, webhook_id;
        END IF;
    END IF;
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log error but don't fail the update
        RAISE WARNING 'Error in auto_email_trigger: %, SQLSTATE: %', SQLERRM, SQLSTATE;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 3. Create comprehensive monitoring view
CREATE OR REPLACE VIEW v_email_automation_status AS
SELECT 
    a.id as application_id,
    c.email as candidate_email,
    c.full_name as candidate_name,
    a.status as current_status,
    a.position,
    a.email_sent,
    a.email_template,
    a.auto_processed,
    a.last_action_date,
    a.updated_at as application_updated,
    
    -- Webhook queue info
    wq.id as webhook_id,
    wq.operation as webhook_operation,
    wq.processed as webhook_processed,
    wq.created_at as webhook_created,
    wq.processed_at as webhook_processed_at,
    wq.attempts as webhook_attempts,
    wq.error_message as webhook_error,
    
    -- Email log info
    el.id as email_log_id,
    el.sent_at as email_sent_at,
    el.status as email_status,
    el.opened_at,
    el.clicked_at,
    
    -- Status categorization
    CASE 
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND a.email_sent = false THEN 'EMAIL_PENDING'
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND a.email_sent = true AND (wq.processed = false OR wq.processed IS NULL) THEN 'EMAIL_QUEUED'
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND wq.processed = true AND (el.status = 'sent' OR el.status = 'success') THEN 'EMAIL_SENT'
        WHEN a.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND wq.processed = true AND el.status = 'failed' THEN 'EMAIL_FAILED'
        WHEN a.status = 'PENDING' THEN 'NO_EMAIL_REQUIRED'
        ELSE 'UNKNOWN'
    END as email_automation_status,
    
    -- Time tracking
    EXTRACT(EPOCH FROM (COALESCE(wq.processed_at, NOW()) - a.updated_at)) as processing_time_seconds

FROM applications a
JOIN candidates c ON a.candidate_id = c.id
LEFT JOIN webhook_queue wq ON wq.payload->>'application_id' = a.id::text 
    AND wq.operation = 'SEND_EMAIL'
LEFT JOIN email_logs el ON el.application_id = a.id
ORDER BY a.updated_at DESC;

-- 4. Debug function for troubleshooting
CREATE OR REPLACE FUNCTION debug_email_automation(application_id_input UUID)
RETURNS TABLE (
    step TEXT,
    status TEXT,
    details JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 'APPLICATION' as step, 'INFO' as status, 
           to_jsonb(a.*) as details
    FROM applications a 
    WHERE a.id = application_id_input
    
    UNION ALL
    
    SELECT 'CANDIDATE' as step, 'INFO' as status,
           to_jsonb(c.*) as details  
    FROM applications a
    JOIN candidates c ON a.candidate_id = c.id
    WHERE a.id = application_id_input
    
    UNION ALL
    
    SELECT 'WEBHOOK_QUEUE' as step, 'INFO' as status,
           to_jsonb(wq.*) as details
    FROM webhook_queue wq
    WHERE wq.payload->>'application_id' = application_id_input::text
    
    UNION ALL
    
    SELECT 'EMAIL_LOGS' as step, 'INFO' as status,
           to_jsonb(el.*) as details
    FROM email_logs el
    WHERE el.application_id = application_id_input
    
    UNION ALL
    
    SELECT 'HR_ACTIONS' as step, 'INFO' as status,
           to_jsonb(ha.*) as details
    FROM hr_actions ha
    WHERE ha.application_id = application_id_input;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 5. Function to manually trigger email for testing
CREATE OR REPLACE FUNCTION trigger_manual_email(application_id_input UUID)
RETURNS BOOLEAN AS $$
DECLARE
    app_record RECORD;
    result BOOLEAN := false;
BEGIN
    -- Get application record
    SELECT * INTO app_record
    FROM applications 
    WHERE id = application_id_input;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Application not found: %', application_id_input;
    END IF;
    
    -- Reset email flags to force trigger
    UPDATE applications 
    SET 
        email_sent = false,
        auto_processed = false,
        updated_at = NOW()
    WHERE id = application_id_input;
    
    -- Trigger the email by updating a non-critical field
    UPDATE applications 
    SET last_action_date = NOW()
    WHERE id = application_id_input;
    
    result := true;
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error in trigger_manual_email: %', SQLERRM;
        RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 6. Ensure trigger is properly attached
DROP TRIGGER IF EXISTS trigger_auto_email ON public.applications;
CREATE TRIGGER trigger_auto_email
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_email_trigger();

-- 7. Add helpful comments
COMMENT ON FUNCTION validate_status_transition(TEXT, TEXT) IS 
'Validates status transitions to prevent invalid workflow changes';

COMMENT ON FUNCTION auto_email_trigger() IS 
'Enhanced email automation trigger with validation, error handling, and comprehensive logging';

COMMENT ON VIEW v_email_automation_status IS 
'Comprehensive monitoring view for email automation pipeline';

COMMENT ON FUNCTION debug_email_automation(UUID) IS 
'Debug function to troubleshoot email automation issues for specific applications';

COMMENT ON FUNCTION trigger_manual_email(UUID) IS 
'Manually trigger email automation for testing purposes';

-- 8. Grant necessary permissions
GRANT EXECUTE ON FUNCTION validate_status_transition(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION debug_email_automation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION trigger_manual_email(UUID) TO authenticated;
GRANT SELECT ON v_email_automation_status TO authenticated;