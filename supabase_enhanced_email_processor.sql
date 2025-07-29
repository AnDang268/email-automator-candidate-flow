-- ENHANCED EMAIL PROCESSOR FOR SUPABASE EDGE FUNCTIONS
-- This function improves webhook processing efficiency and reliability

-- 1. Function to get next batch of webhooks for processing
CREATE OR REPLACE FUNCTION public.get_webhook_batch(batch_size INTEGER DEFAULT 10)
RETURNS TABLE(
    id UUID,
    table_name TEXT,
    operation TEXT,
    payload JSONB,
    created_at TIMESTAMPTZ,
    attempts INTEGER,
    max_attempts INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        w.id,
        w.table_name,
        w.operation,
        w.payload,
        w.created_at,
        w.attempts,
        w.max_attempts
    FROM public.webhook_queue w
    WHERE w.processed = false
    AND w.attempts < w.max_attempts
    AND w.created_at <= NOW() - INTERVAL '30 seconds' -- Prevent race conditions
    ORDER BY w.created_at ASC
    LIMIT batch_size
    FOR UPDATE SKIP LOCKED; -- Prevent concurrent processing
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 2. Function to mark webhook as processed
CREATE OR REPLACE FUNCTION public.mark_webhook_processed(
    webhook_id UUID,
    success BOOLEAN DEFAULT true,
    error_msg TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    current_attempts INTEGER;
    max_att INTEGER;
BEGIN
    -- Get current attempts and max attempts
    SELECT attempts, max_attempts INTO current_attempts, max_att
    FROM public.webhook_queue
    WHERE id = webhook_id;
    
    IF NOT FOUND THEN
        RETURN false;
    END IF;
    
    IF success THEN
        -- Mark as successfully processed
        UPDATE public.webhook_queue
        SET processed = true,
            processed_at = NOW(),
            error_message = NULL
        WHERE id = webhook_id;
    ELSE
        -- Increment attempts, mark as processed if max attempts reached
        UPDATE public.webhook_queue
        SET attempts = current_attempts + 1,
            error_message = error_msg,
            processed = (current_attempts + 1) >= max_att,
            processed_at = CASE WHEN (current_attempts + 1) >= max_att THEN NOW() ELSE NULL END
        WHERE id = webhook_id;
    END IF;
    
    RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 3. Function to validate email payload
CREATE OR REPLACE FUNCTION public.validate_email_payload(payload JSONB)
RETURNS TABLE(is_valid BOOLEAN, error_message TEXT) AS $$
BEGIN
    -- Check required fields
    IF payload IS NULL THEN
        RETURN QUERY SELECT false, 'Payload is null';
        RETURN;
    END IF;
    
    IF payload->>'candidate_email' IS NULL OR TRIM(payload->>'candidate_email') = '' THEN
        RETURN QUERY SELECT false, 'Missing or empty candidate_email';
        RETURN;
    END IF;
    
    IF payload->>'template_code' IS NULL OR TRIM(payload->>'template_code') = '' THEN
        RETURN QUERY SELECT false, 'Missing or empty template_code';
        RETURN;
    END IF;
    
    IF payload->>'candidate_name' IS NULL OR TRIM(payload->>'candidate_name') = '' THEN
        RETURN QUERY SELECT false, 'Missing or empty candidate_name';
        RETURN;
    END IF;
    
    -- Validate email format
    IF NOT (payload->>'candidate_email' ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') THEN
        RETURN QUERY SELECT false, 'Invalid email format';
        RETURN;
    END IF;
    
    RETURN QUERY SELECT true, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 4. Function to create webhook queue entry with validation
CREATE OR REPLACE FUNCTION public.create_webhook_entry(
    p_table_name TEXT,
    p_operation TEXT,
    p_payload JSONB,
    p_max_attempts INTEGER DEFAULT 3
) RETURNS UUID AS $$
DECLARE
    webhook_id UUID;
    validation_result RECORD;
BEGIN
    -- Validate payload if it's an email operation
    IF p_operation LIKE 'SEND_%' THEN
        SELECT * INTO validation_result FROM public.validate_email_payload(p_payload);
        
        IF NOT validation_result.is_valid THEN
            RAISE EXCEPTION 'Invalid email payload: %', validation_result.error_message;
        END IF;
    END IF;
    
    -- Insert webhook entry
    INSERT INTO public.webhook_queue (
        table_name,
        operation,
        payload,
        created_at,
        processed,
        attempts,
        max_attempts
    ) VALUES (
        p_table_name,
        p_operation,
        p_payload,
        NOW(),
        false,
        0,
        p_max_attempts
    ) RETURNING id INTO webhook_id;
    
    RETURN webhook_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 5. Function to get webhook queue statistics
CREATE OR REPLACE FUNCTION public.get_webhook_stats()
RETURNS TABLE(
    total_pending INTEGER,
    total_processed_today INTEGER,
    total_failed_today INTEGER,
    oldest_pending TIMESTAMPTZ,
    avg_processing_time INTERVAL
) AS $$
BEGIN
    RETURN QUERY
    WITH stats AS (
        SELECT 
            COUNT(*) FILTER (WHERE processed = false) as pending,
            COUNT(*) FILTER (WHERE processed = true AND DATE(processed_at) = CURRENT_DATE) as processed_today,
            COUNT(*) FILTER (WHERE processed = true AND error_message IS NOT NULL AND DATE(processed_at) = CURRENT_DATE) as failed_today,
            MIN(created_at) FILTER (WHERE processed = false) as oldest,
            AVG(processed_at - created_at) FILTER (WHERE processed = true AND processed_at IS NOT NULL) as avg_time
        FROM public.webhook_queue
        WHERE created_at > NOW() - INTERVAL '7 days'
    )
    SELECT 
        pending::INTEGER,
        processed_today::INTEGER,
        failed_today::INTEGER,
        oldest,
        avg_time
    FROM stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 6. Function to cleanup old webhook entries
CREATE OR REPLACE FUNCTION public.cleanup_old_webhooks(days_to_keep INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.webhook_queue
    WHERE processed = true
    AND processed_at < NOW() - (days_to_keep || ' days')::INTERVAL;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RAISE NOTICE 'Cleaned up % old webhook entries', deleted_count;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 7. Enhanced trigger for applications with better duplicate prevention
CREATE OR REPLACE FUNCTION public.enhanced_application_email_trigger()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
    webhook_id UUID;
    duplicate_exists BOOLEAN := false;
    validation_result RECORD;
BEGIN
    -- Only process status changes to email-triggering statuses
    IF NEW.status NOT IN ('INTERVIEW', 'ACCEPT', 'REJECT') THEN
        RETURN NEW;
    END IF;
    
    -- Check if status actually changed
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;
    
    -- More robust duplicate check
    SELECT EXISTS(
        SELECT 1 FROM public.webhook_queue 
        WHERE payload->>'application_id' = NEW.id::text 
        AND payload->>'status' = NEW.status 
        AND operation = 'SEND_EMAIL'
        AND created_at > NOW() - INTERVAL '2 hours' -- Extended window
        AND (processed = false OR (processed = true AND error_message IS NULL))
    ) INTO duplicate_exists;
    
    IF duplicate_exists THEN
        RAISE NOTICE 'Email already exists for application % with status %', NEW.id, NEW.status;
        RETURN NEW;
    END IF;
    
    -- Get candidate info with better error handling
    BEGIN
        SELECT 
            id,
            email,
            full_name,
            phone
        INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
        IF NOT FOUND THEN
            RAISE WARNING 'Candidate % not found for application %', NEW.candidate_id, NEW.id;
            RETURN NEW;
        END IF;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Error fetching candidate %: %', NEW.candidate_id, SQLERRM;
        RETURN NEW;
    END;
    
    -- Determine template code
    template_code := CASE NEW.status
        WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
        WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
        WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
        ELSE 'TEMPLATE_DEFAULT'
    END;
    
    -- Create comprehensive payload
    DECLARE
        email_payload JSONB := jsonb_build_object(
            'application_id', NEW.id,
            'candidate_id', NEW.candidate_id,
            'candidate_email', COALESCE(TRIM(candidate_record.email), ''),
            'candidate_name', COALESCE(TRIM(candidate_record.full_name), 'Unknown'),
            'candidate_phone', COALESCE(candidate_record.phone, ''),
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
            'created_by_trigger', true
        );
    BEGIN
        -- Use the validation function
        SELECT * INTO validation_result FROM public.validate_email_payload(email_payload);
        
        IF NOT validation_result.is_valid THEN
            RAISE WARNING 'Invalid email payload for application %: %', NEW.id, validation_result.error_message;
            RETURN NEW;
        END IF;
        
        -- Create webhook entry
        webhook_id := public.create_webhook_entry('applications', 'SEND_EMAIL', email_payload, 3);
        
        RAISE NOTICE 'Created webhook entry % for application % status change % → %', 
            webhook_id, NEW.id, COALESCE(OLD.status, 'NEW'), NEW.status;
            
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'Failed to create webhook entry for application %: %', NEW.id, SQLERRM;
    END;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 8. Replace the trigger
DROP TRIGGER IF EXISTS enhanced_email_trigger ON public.applications;
CREATE TRIGGER enhanced_email_trigger
    AFTER UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.enhanced_application_email_trigger();

-- 9. Add comments for documentation
COMMENT ON FUNCTION public.get_webhook_batch(INTEGER) IS 'Gets next batch of unprocessed webhooks with row locking';
COMMENT ON FUNCTION public.mark_webhook_processed(UUID, BOOLEAN, TEXT) IS 'Marks webhook as processed with success/failure status';
COMMENT ON FUNCTION public.validate_email_payload(JSONB) IS 'Validates email payload structure and required fields';
COMMENT ON FUNCTION public.create_webhook_entry(TEXT, TEXT, JSONB, INTEGER) IS 'Creates webhook entry with payload validation';
COMMENT ON FUNCTION public.get_webhook_stats() IS 'Returns webhook queue statistics and performance metrics';
COMMENT ON FUNCTION public.cleanup_old_webhooks(INTEGER) IS 'Removes old processed webhook entries to maintain performance';

-- Verify the setup
DO $$
BEGIN
    RAISE NOTICE 'Enhanced webhook processing system installed successfully!';
    RAISE NOTICE 'Available functions: get_webhook_batch, mark_webhook_processed, validate_email_payload, create_webhook_entry, get_webhook_stats, cleanup_old_webhooks';
END $$;