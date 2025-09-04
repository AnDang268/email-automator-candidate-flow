-- Fix webhook completely - create trigger and update function to actually call n8n
-- The current function only logs, and trigger doesn't exist

-- First, update the function to actually call webhook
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
        
        -- Call n8n webhook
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

-- Create the trigger that was missing
DROP TRIGGER IF EXISTS trigger_call_n8n_webhook ON public.webhook_queue;
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- Verify trigger was created
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'trigger_call_n8n_webhook'
    ) THEN
        RAISE EXCEPTION 'Trigger trigger_call_n8n_webhook was not created successfully';
    ELSE
        RAISE NOTICE 'Trigger trigger_call_n8n_webhook created successfully';
    END IF;
END $$;

-- Add comment
COMMENT ON FUNCTION public.call_n8n_webhook() IS 
'Calls n8n webhook when email is queued for processing';

COMMENT ON TRIGGER trigger_call_n8n_webhook ON public.webhook_queue IS 
'Triggers n8n webhook call when new email is queued'; 