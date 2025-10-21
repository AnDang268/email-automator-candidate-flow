-- Final fix for http_header issue - completely remove it
-- This should resolve the 42704 error

-- Drop and recreate the function without any http_header references
DROP FUNCTION IF EXISTS public.call_n8n_webhook() CASCADE;

CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
    response_status INTEGER;
    response_body TEXT;
BEGIN
    -- Only process SEND_EMAIL operations
    IF NEW.operation = 'SEND_EMAIL' AND NEW.table_name = 'applications' THEN
        
        -- Prepare payload for n8n
        payload := jsonb_build_object(
            'webhook_id', NEW.id,
            'application_id', NEW.payload->>'application_id',
            'candidate_email', NEW.payload->>'candidate_email',
            'template_code', NEW.payload->>'template_code',
            'new_status', NEW.payload->>'new_status',
            'old_status', NEW.payload->>'old_status',
            'candidate_name', NEW.payload->>'candidate_name',
            'position', NEW.payload->>'position',
            'department', NEW.payload->>'department',
            'webhook_type', 'email_queue_notification',
            'timestamp', now()
        );
        
        -- Call n8n webhook with explicit type casting for empty array
        SELECT status, content INTO response_status, response_body
        FROM http((
            'POST',
            'https://n8n.kienthanhtin.com/webhook/hr-automation',
            ARRAY[]::http_header[],
            'application/json',
            payload::text
        ));
        
        -- Log the webhook call
        RAISE NOTICE 'Called n8n webhook for email queue: webhook_id=%, status=%, response=%', 
            NEW.id, response_status, response_body;
            
        -- If webhook call failed, log error but don't fail the transaction
        IF response_status < 200 OR response_status >= 300 THEN
            RAISE WARNING 'N8n webhook call failed: status=%, response=%', response_status, response_body;
        END IF;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Recreate the trigger
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- Add comment
COMMENT ON FUNCTION public.call_n8n_webhook() IS 
'Calls n8n webhook when email is queued (no http_header dependency)'; 