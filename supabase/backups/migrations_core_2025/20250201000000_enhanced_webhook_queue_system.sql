-- Enhanced Webhook Queue System for Email Automation
-- This migration enhances the existing webhook queue system to support:
-- 1. New row insertion for each email to be sent
-- 2. Status tracking to prevent duplicate emails for same candidate status
-- 3. Only send emails for status changes to INTERVIEW, REJECT, ACCEPT

-- 1. Add email status tracking to applications table
ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS email_status_sent JSONB DEFAULT '{}'::jsonb;

-- Update existing records to have empty email status tracking
UPDATE public.applications 
SET email_status_sent = '{}'::jsonb 
WHERE email_status_sent IS NULL;

-- 2. Create function to check if email was already sent for this status
CREATE OR REPLACE FUNCTION has_email_been_sent_for_status(
    app_id UUID,
    status_code TEXT
) RETURNS BOOLEAN AS $$
DECLARE
    email_sent BOOLEAN := false;
BEGIN
    SELECT COALESCE((email_status_sent->>status_code)::boolean, false)
    INTO email_sent
    FROM public.applications
    WHERE id = app_id;
    
    RETURN COALESCE(email_sent, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 3. Create function to mark email as sent for specific status
CREATE OR REPLACE FUNCTION mark_email_sent_for_status(
    app_id UUID,
    status_code TEXT
) RETURNS VOID AS $$
BEGIN
    UPDATE public.applications
    SET email_status_sent = COALESCE(email_status_sent, '{}'::jsonb) || jsonb_build_object(status_code, true)
    WHERE id = app_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 4. Enhanced email trigger function that inserts new rows for each email
CREATE OR REPLACE FUNCTION public.enhanced_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    should_send_email BOOLEAN := false;
    webhook_id UUID;
    email_already_sent BOOLEAN := false;
BEGIN
    -- Only process status changes to email-triggering statuses
    IF NEW.status NOT IN ('INTERVIEW', 'ACCEPT', 'REJECT') THEN
        RETURN NEW;
    END IF;
    
    -- Check if status actually changed
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;
    
    -- Check if email was already sent for this status
    email_already_sent := has_email_been_sent_for_status(NEW.id, NEW.status);
    
    IF email_already_sent THEN
        RAISE NOTICE 'Email already sent for application % with status %', NEW.id, NEW.status;
        RETURN NEW;
    END IF;
    
    -- Get candidate info
    SELECT * INTO candidate_record
    FROM public.candidates
    WHERE id = NEW.candidate_id;
    
    IF NOT FOUND OR candidate_record.email IS NULL OR candidate_record.email = '' THEN
        RAISE WARNING 'Cannot send email: candidate % not found or has no email', NEW.candidate_id;
        RETURN NEW;
    END IF;
    
    -- Determine template code
    template_code := CASE NEW.status
        WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
        WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
        WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
    END;
    
    -- Insert NEW ROW into webhook queue for this email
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
        jsonb_build_object(
            'application_id', NEW.id,
            'candidate_id', NEW.candidate_id,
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
            'start_date', NEW.start_date,
            'decision_reason', NEW.decision_reason,
            'hr_handler', NEW.hr_handler,
            'priority', NEW.priority,
            'notes', NEW.notes,
            'transition', jsonb_build_object(
                'from', OLD.status,
                'to', NEW.status,
                'timestamp', NOW()
            ),
            'webhook_type', 'candidate_status_email',
            'email_purpose', 'status_change_notification'
        ),
        NOW(),
        false,
        0,
        3
    ) RETURNING id INTO webhook_id;
    
    RAISE NOTICE 'Created webhook queue entry % for application % status change to %', 
        webhook_id, NEW.id, NEW.status;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 5. Replace the existing trigger with the enhanced version
DROP TRIGGER IF EXISTS applications_email_trigger ON public.applications;

CREATE TRIGGER applications_email_trigger
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.enhanced_email_trigger();

-- 6. Create function to mark email as sent after successful webhook processing
CREATE OR REPLACE FUNCTION public.mark_webhook_email_sent()
RETURNS trigger AS $$
DECLARE
    app_id UUID;
    status_code TEXT;
BEGIN
    -- Only process SEND_EMAIL webhooks that are being marked as processed
    IF NEW.operation != 'SEND_EMAIL' OR NEW.processed != true OR OLD.processed = true THEN
        RETURN NEW;
    END IF;
    
    -- Extract application info from payload
    app_id := (NEW.payload->>'application_id')::UUID;
    status_code := NEW.payload->>'status';
    
    IF app_id IS NOT NULL AND status_code IS NOT NULL THEN
        -- Mark email as sent for this status
        PERFORM mark_email_sent_for_status(app_id, status_code);
        
        RAISE NOTICE 'Marked email as sent for application % status %', app_id, status_code;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 7. Create trigger to mark emails as sent when webhook is processed
DROP TRIGGER IF EXISTS webhook_processed_trigger ON public.webhook_queue;

CREATE TRIGGER webhook_processed_trigger
    AFTER UPDATE ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.mark_webhook_email_sent();

-- 8. Add index for better performance on email status tracking
CREATE INDEX IF NOT EXISTS idx_applications_email_status_sent
ON public.applications USING GIN (email_status_sent);

-- 9. Create view for monitoring email queue status
CREATE OR REPLACE VIEW public.v_email_queue_status AS
SELECT 
    wq.id as webhook_id,
    wq.created_at,
    wq.processed,
    wq.processed_at,
    wq.attempts,
    wq.max_attempts,
    wq.error_message,
    (wq.payload->>'application_id')::UUID as application_id,
    wq.payload->>'candidate_email' as candidate_email,
    wq.payload->>'candidate_name' as candidate_name,
    wq.payload->>'template_code' as template_code,
    wq.payload->>'status' as target_status,
    wq.payload->>'position' as position,
    wq.payload->'transition'->>'from' as status_from,
    wq.payload->'transition'->>'to' as status_to,
    CASE 
        WHEN wq.processed = true THEN 'SENT'
        WHEN wq.attempts >= wq.max_attempts THEN 'FAILED'
        ELSE 'PENDING'
    END as email_status
FROM public.webhook_queue wq
WHERE wq.operation = 'SEND_EMAIL'
  AND wq.table_name = 'applications'
ORDER BY wq.created_at DESC;

-- 10. Grant necessary permissions
GRANT SELECT ON public.v_email_queue_status TO authenticated;
GRANT EXECUTE ON FUNCTION has_email_been_sent_for_status(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION mark_email_sent_for_status(UUID, TEXT) TO authenticated;

-- 11. Log the migration completion
INSERT INTO public.webhook_queue (
    table_name, 
    operation, 
    payload, 
    created_at, 
    processed
) VALUES (
    'system',
    'MIGRATION_LOG',
    jsonb_build_object(
        'migration', 'enhanced_webhook_queue_system',
        'version', '20250201000000',
        'description', 'Enhanced webhook queue system for email automation',
        'features', jsonb_build_array(
            'New row insertion for each email',
            'Status-based email tracking',
            'Duplicate email prevention',
            'Enhanced monitoring view'
        )
    ),
    NOW(),
    true
);

COMMENT ON COLUMN public.applications.email_status_sent IS 'JSON object tracking which email statuses have been sent to prevent duplicates';
COMMENT ON FUNCTION public.enhanced_email_trigger() IS 'Enhanced trigger that inserts new webhook queue rows for email sending with duplicate prevention';
COMMENT ON VIEW public.v_email_queue_status IS 'Monitoring view for email queue status and processing';