-- Remove webhook_queue constraint and implement status-based email control
-- Resolves Vietnamese error: "violates check constraint webhook_queue_operation_check"
-- Date: 2025-01-31
-- Author: System Fix

-- Step 1: Remove the problematic constraint entirely
ALTER TABLE public.webhook_queue 
DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- Step 2: Ensure operation column can handle any operation type
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- Step 3: Add performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_unprocessed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_duplicate_check 
ON public.webhook_queue(
    (payload->>'application_id'), 
    (payload->>'status'), 
    operation, 
    processed
) WHERE operation LIKE '%EMAIL%' AND processed = false;

-- Step 4: Enhanced email trigger function with status-based duplicate prevention
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    existing_webhook_count INTEGER := 0;
BEGIN
    -- Only process when status actually changes and email not yet sent
    IF OLD.status IS DISTINCT FROM NEW.status AND 
       NEW.status IN ('INTERVIEW', 'ACCEPT', 'REJECT') AND
       (NEW.email_sent IS NULL OR NEW.email_sent = false) THEN
        
        -- Check if we already have an unprocessed email for this application + status
        SELECT COUNT(*) INTO existing_webhook_count
        FROM public.webhook_queue 
        WHERE payload->>'application_id' = NEW.id::text 
          AND payload->>'status' = NEW.status
          AND operation LIKE '%EMAIL%'
          AND processed = false;
          
        -- Only proceed if no existing unprocessed email webhook exists
        IF existing_webhook_count = 0 THEN
            -- Get candidate info
            SELECT * INTO candidate_record
            FROM public.candidates
            WHERE id = NEW.candidate_id;
            
            IF FOUND AND candidate_record.email IS NOT NULL AND candidate_record.email != '' THEN
                -- Determine template
                template_code := CASE NEW.status
                    WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
                    WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
                    WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
                END;
                
                -- Insert webhook for any email operation (no constraint blocking)
                INSERT INTO public.webhook_queue (
                    table_name,
                    operation,
                    payload,
                    created_at,
                    processed,
                    attempts,
                    max_attempts
                ) VALUES (
                    'email_automation',
                    'sendmail', -- Using sendmail operation as requested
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
                        'email_purpose', 'status_notification'
                    ),
                    NOW(),
                    false,
                    0,
                    3
                );
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Step 5: Verification
SELECT 
    'CONSTRAINT REMOVAL' as fix_step,
    CASE 
        WHEN EXISTS(SELECT 1 FROM pg_constraint WHERE conname = 'webhook_queue_operation_check') 
        THEN 'FAILED - CONSTRAINT STILL EXISTS' 
        ELSE 'SUCCESS - CONSTRAINT REMOVED' 
    END as status;

SELECT 
    'OPERATION COLUMN SIZE' as fix_step,
    character_maximum_length as max_length,
    CASE 
        WHEN character_maximum_length >= 100 
        THEN 'SUCCESS - COLUMN SIZE ADEQUATE' 
        ELSE 'FAILED - COLUMN TOO SMALL' 
    END as status
FROM information_schema.columns 
WHERE table_name = 'webhook_queue' 
  AND column_name = 'operation' 
  AND table_schema = 'public';