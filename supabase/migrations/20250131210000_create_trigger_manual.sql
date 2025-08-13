-- Create trigger manually to activate webhook
-- This should work since we have the function ready

-- Create the trigger (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'trigger_call_n8n_webhook'
    ) THEN
        CREATE TRIGGER trigger_call_n8n_webhook
            AFTER INSERT ON public.webhook_queue
            FOR EACH ROW
            EXECUTE FUNCTION public.call_n8n_webhook();
    END IF;
END $$;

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