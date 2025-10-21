-- Create webhook trigger manually to ensure it works
-- This will trigger when new email is queued

-- First, ensure the function exists
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
BEGIN
    -- Only process SEND_EMAIL operations
    IF NEW.operation = 'SEND_EMAIL' AND NEW.table_name = 'applications' THEN
        
        -- Log the webhook call
        RAISE NOTICE 'Email queued for n8n processing: webhook_id=%, candidate_email=%, template_code=%, new_status=%', 
            NEW.id, 
            NEW.payload->>'candidate_email',
            NEW.payload->>'template_code',
            NEW.payload->>'new_status';
            
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Create the trigger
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
'Logs email queue entries for n8n processing';

COMMENT ON TRIGGER trigger_call_n8n_webhook ON public.webhook_queue IS 
'Logs when new email is queued for n8n processing'; 