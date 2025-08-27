-- Enhanced email trigger logic with support for both N8N and DIRECT email methods
-- Checks active email configuration and sends via appropriate method

CREATE OR REPLACE FUNCTION public.fn_candidate_status_webhook()
RETURNS trigger AS $$
DECLARE
    candidate_record RECORD;
    webhook_payload JSONB;
    template_code TEXT;
    active_email_config RECORD;
    email_result JSONB;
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
                    -- Send email directly using Supabase Edge Function
                    BEGIN
                        SELECT extensions.http(
                            'POST',
                            current_setting('app.supabase_url') || '/functions/v1/send-candidate-status-email',
                            ARRAY[extensions.http_header('Authorization', 'Bearer ' || current_setting('app.supabase_anon_key'))],
                            'application/json',
                            webhook_payload::text
                        ) INTO email_result;
                        
                        -- Update application with direct send result
                        UPDATE public.applications 
                        SET 
                            email_sent = true,
                            email_template = template_code,
                            auto_processed = true,
                            updated_at = NOW()
                        WHERE id = NEW.id;
                        
                        RAISE NOTICE 'Email sent directly for application %: % -> % (template: %)', 
                            NEW.id, OLD.status, NEW.status, template_code;
                            
                    EXCEPTION WHEN OTHERS THEN
                        RAISE WARNING 'Direct email failed for application %, falling back to webhook queue: %', NEW.id, SQLERRM;
                        -- Fall back to webhook queue if direct send fails
                        INSERT INTO public.webhook_queue (
                            table_name, operation, payload, created_at, processed, attempts, max_attempts
                        ) VALUES (
                            'applications', 'SEND_EMAIL', webhook_payload, now(), false, 0, 3
                        );
                    END;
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
                    
                    RAISE NOTICE 'Email webhook queued for application %: % -> % (template: %)', 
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

-- Add comment to document the enhanced functionality
COMMENT ON FUNCTION public.fn_candidate_status_webhook() IS 
'Enhanced candidate status webhook - supports both N8N webhook and direct SMTP email methods based on active configuration'; 