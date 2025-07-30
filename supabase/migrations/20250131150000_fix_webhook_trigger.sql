-- Fix webhook trigger - ensure it's properly created
-- Drop and recreate the trigger to make sure it works

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS trigger_call_n8n_webhook ON public.webhook_queue;

-- Create the trigger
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
COMMENT ON TRIGGER trigger_call_n8n_webhook ON public.webhook_queue IS 
'Triggers n8n webhook call when new email is queued'; 