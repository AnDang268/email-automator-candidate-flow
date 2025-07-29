-- COMPREHENSIVE WEBHOOK QUEUE FIX FOR SUPABASE
-- This script fixes constraint issues and improves email processing reliability

-- 1. Drop existing problematic constraint
ALTER TABLE public.webhook_queue DROP CONSTRAINT IF EXISTS webhook_queue_operation_check;

-- 2. Ensure column can handle all operation types
ALTER TABLE public.webhook_queue 
ALTER COLUMN operation TYPE varchar(100);

-- 3. Add comprehensive constraint with all supported operations
ALTER TABLE public.webhook_queue 
ADD CONSTRAINT webhook_queue_operation_check 
CHECK (operation IN (
    'INSERT', 'UPDATE', 'DELETE',
    'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME',
    'SEND_INTERVIEW_INVITATION', 'SEND_JOB_OFFER', 'SEND_REJECTION'
));

-- 4. Add missing columns if they don't exist
ALTER TABLE public.webhook_queue 
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS error_message TEXT,
ADD COLUMN IF NOT EXISTS attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_attempts INTEGER DEFAULT 3;

-- 5. Create performance indexes
CREATE INDEX IF NOT EXISTS idx_webhook_queue_operation_processed 
ON public.webhook_queue(operation, processed) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_created_at 
ON public.webhook_queue(created_at) WHERE processed = false;

CREATE INDEX IF NOT EXISTS idx_webhook_queue_table_operation
ON public.webhook_queue(table_name, operation) WHERE processed = false;

-- 6. Clean up any corrupted/invalid entries
DELETE FROM public.webhook_queue 
WHERE operation NOT IN (
    'INSERT', 'UPDATE', 'DELETE',
    'SEND_EMAIL', 'SEND_ACTIVATION_EMAIL', 'SEND_PASSWORD_RESET', 
    'SEND_FORGOT_PASSWORD', 'SEND_PASSWORD', 'SEND_WELCOME',
    'SEND_INTERVIEW_INVITATION', 'SEND_JOB_OFFER', 'SEND_REJECTION'
);

-- 7. Reset failed entries that should be retried
UPDATE public.webhook_queue 
SET processed = false, 
    attempts = 0, 
    error_message = NULL,
    processed_at = NULL
WHERE processed = true 
AND error_message IS NOT NULL 
AND attempts < max_attempts
AND created_at > NOW() - INTERVAL '24 hours';

-- 8. Enhanced email trigger function with better error handling
CREATE OR REPLACE FUNCTION public.enhanced_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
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
    
    -- Check if email was already sent for this status (prevent duplicates)
    SELECT EXISTS(
        SELECT 1 FROM public.webhook_queue 
        WHERE payload->>'application_id' = NEW.id::text 
        AND payload->>'status' = NEW.status 
        AND operation = 'SEND_EMAIL'
        AND created_at > NOW() - INTERVAL '1 hour'
    ) INTO email_already_sent;
    
    IF email_already_sent THEN
        RAISE NOTICE 'Email already queued for application % with status %', NEW.id, NEW.status;
        RETURN NEW;
    END IF;
    
    -- Get candidate info with error handling
    BEGIN
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
        IF NOT FOUND THEN
            RAISE WARNING 'Candidate % not found for application %', NEW.candidate_id, NEW.id;
            RETURN NEW;
        END IF;
        
        IF candidate_record.email IS NULL OR TRIM(candidate_record.email) = '' THEN
            RAISE WARNING 'Candidate % has no valid email address', NEW.candidate_id;
            RETURN NEW;
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Error fetching candidate %: %', NEW.candidate_id, SQLERRM;
        RETURN NEW;
    END;
    
    -- Determine template code based on status
    template_code := CASE NEW.status
        WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
        WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
        WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
        ELSE 'TEMPLATE_DEFAULT'
    END;
    
    -- Insert into webhook queue with comprehensive payload
    BEGIN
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
                'candidate_email', TRIM(candidate_record.email),
                'candidate_name', COALESCE(candidate_record.full_name, 'Unknown'),
                'template_code', template_code,
                'status', NEW.status,
                'position', COALESCE(NEW.position, ''),
                'department', COALESCE(NEW.department, ''),
                'interview_date', NEW.interview_date,
                'interview_location', NEW.interview_location,
                'interviewer', NEW.interviewer,
                'interview_type', NEW.interview_type,
                'salary_offer', NEW.salary_offer,
                'start_date', NEW.start_date,
                'decision_reason', NEW.decision_reason,
                'hr_handler', NEW.hr_handler,
                'priority', COALESCE(NEW.priority, 'normal'),
                'notes', NEW.notes,
                'transition', jsonb_build_object(
                    'from', COALESCE(OLD.status, 'NEW'),
                    'to', NEW.status,
                    'timestamp', NOW()
                ),
                'webhook_type', 'candidate_status_email',
                'email_purpose', 'status_change_notification',
                'retry_count', 0
            ),
            NOW(),
            false,
            0,
            3
        ) RETURNING id INTO webhook_id;
        
        RAISE NOTICE 'Created webhook queue entry % for application % status change % → %', 
            webhook_id, NEW.id, COALESCE(OLD.status, 'NEW'), NEW.status;
            
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Failed to create webhook queue entry for application %: %', NEW.id, SQLERRM;
    END;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 9. Create function to manually process stuck webhooks
CREATE OR REPLACE FUNCTION public.process_stuck_webhooks()
RETURNS TABLE(processed_count INTEGER, error_count INTEGER) AS $$
DECLARE
    webhook_record RECORD;
    proc_count INTEGER := 0;
    err_count INTEGER := 0;
BEGIN
    -- Process webhooks that are old but not processed
    FOR webhook_record IN 
        SELECT * FROM public.webhook_queue 
        WHERE processed = false 
        AND created_at < NOW() - INTERVAL '5 minutes'
        AND attempts < max_attempts
        ORDER BY created_at ASC
        LIMIT 50
    LOOP
        BEGIN
            -- Validate webhook payload
            IF webhook_record.payload IS NULL OR 
               webhook_record.payload->>'candidate_email' IS NULL OR
               TRIM(webhook_record.payload->>'candidate_email') = '' THEN
                
                UPDATE public.webhook_queue 
                SET processed = true,
                    processed_at = NOW(),
                    error_message = 'Invalid payload or missing email'
                WHERE id = webhook_record.id;
                
                err_count := err_count + 1;
                CONTINUE;
            END IF;
            
            -- Reset for retry if not too many attempts
            UPDATE public.webhook_queue 
            SET attempts = attempts + 1,
                error_message = NULL
            WHERE id = webhook_record.id;
            
            proc_count := proc_count + 1;
            
        EXCEPTION WHEN OTHERS THEN
            UPDATE public.webhook_queue 
            SET processed = true,
                processed_at = NOW(),
                error_message = SQLERRM,
                attempts = max_attempts
            WHERE id = webhook_record.id;
            
            err_count := err_count + 1;
        END;
    END LOOP;
    
    RETURN QUERY SELECT proc_count, err_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 10. Create monitoring view for webhook queue status
CREATE OR REPLACE VIEW public.webhook_queue_monitor AS
SELECT 
    operation,
    processed,
    COUNT(*) as count,
    MIN(created_at) as oldest_entry,
    MAX(created_at) as newest_entry,
    AVG(attempts) as avg_attempts
FROM public.webhook_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY operation, processed
ORDER BY operation, processed;

-- Test the fixes
DO $$
BEGIN
    RAISE NOTICE 'Webhook queue constraint fix completed successfully!';
    RAISE NOTICE 'Current unprocessed webhooks: %', (
        SELECT COUNT(*) FROM public.webhook_queue WHERE processed = false
    );
END $$;