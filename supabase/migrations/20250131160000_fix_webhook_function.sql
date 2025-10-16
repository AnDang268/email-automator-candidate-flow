-- Fix webhook function - remove http_header and simplify
-- The http_header function doesn't exist in this Supabase instance

-- Drop function with CASCADE to remove dependent trigger
DROP FUNCTION IF EXISTS public.call_n8n_webhook() CASCADE;

-- Create a simpler webhook function that just logs
CREATE OR REPLACE FUNCTION public.call_n8n_webhook()
RETURNS TRIGGER AS $$
BEGIN
    -- Only process SEND_EMAIL operations
    IF NEW.operation = 'SEND_EMAIL' AND NEW.table_name = 'applications' THEN
        
        -- Log the webhook call instead of making HTTP request
        RAISE NOTICE 'Email queued for n8n processing: webhook_id=%, candidate_email=%, template_code=%, new_status=%', 
            NEW.id, 
            NEW.payload->>'candidate_email',
            NEW.payload->>'template_code',
            NEW.payload->>'new_status';
            
        -- For now, just log. n8n will poll the queue manually
        -- or we can implement a different webhook mechanism later
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Recreate the trigger
DROP TRIGGER IF EXISTS trigger_call_n8n_webhook ON public.webhook_queue;
CREATE TRIGGER trigger_call_n8n_webhook
    AFTER INSERT ON public.webhook_queue
    FOR EACH ROW
    EXECUTE FUNCTION public.call_n8n_webhook();

-- Add comment
COMMENT ON FUNCTION public.call_n8n_webhook() IS 
'Logs email queue entries for n8n processing (simplified version)';

COMMENT ON TRIGGER trigger_call_n8n_webhook ON public.webhook_queue IS 
'Logs when new email is queued for n8n processing'; 