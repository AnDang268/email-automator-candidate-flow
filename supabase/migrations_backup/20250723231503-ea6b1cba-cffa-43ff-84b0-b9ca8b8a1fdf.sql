-- Remove the general n8n trigger that fires on all updates
DROP TRIGGER IF EXISTS trigger_notify_n8n_on_application_update ON public.applications;

-- Update the auto_email_trigger function to be more specific about status changes
CREATE OR REPLACE FUNCTION public.auto_email_trigger()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    candidate_record RECORD;
    template_code TEXT;
BEGIN
    -- Only process when status actually changes (not other field updates)
    IF OLD.status IS DISTINCT FROM NEW.status AND NOT NEW.email_sent THEN
        
        SELECT * INTO candidate_record
        FROM public.candidates
        WHERE id = NEW.candidate_id;
        
        template_code := CASE NEW.status
            WHEN 'INTERVIEW' THEN 'TEMPLATE_INTERVIEW_INVITATION'
            WHEN 'ACCEPT' THEN 'TEMPLATE_JOB_OFFER'  
            WHEN 'REJECT' THEN 'TEMPLATE_POLITE_REJECTION'
            ELSE NULL
        END;
        
        IF template_code IS NOT NULL AND candidate_record.email IS NOT NULL THEN
            INSERT INTO public.webhook_queue (
                table_name,
                operation,
                payload,
                created_at,
                processed
            ) VALUES (
                'email_automation',
                'SEND_EMAIL',
                jsonb_build_object(
                    'application_id', NEW.id,
                    'candidate_email', candidate_record.email,
                    'template_code', template_code,
                    'status', NEW.status,
                    'position', NEW.position,
                    'candidate_name', candidate_record.full_name
                ),
                NOW(),
                false
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$function$;

-- Update the status change trigger to only handle status changes
CREATE OR REPLACE FUNCTION public.trg_applications_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Only process when status changes (not other field updates)
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO webhook_queue (
      table_name,
      operation,
      payload,
      created_at
    ) VALUES (
      'applications',
      'UPDATE_STATUS',
      jsonb_build_object(
        'application_id', NEW.id,
        'old_status', OLD.status,
        'new_status', NEW.status,
        'updated_at', now()
      ),
      now()
    );
  END IF;
  RETURN NEW;
END;
$function$;